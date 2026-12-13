package com.trajectory.details;

import com.trajectory.common.exception.MyDetailsLimitReachedException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.file.FileStorageService;
import com.trajectory.file.StoredFile;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CertificationServiceTest {

    private static final Long USER_ID = 1L;
    /** 13 Dec 2026, 20:00 UTC is already 14 Dec in India, so "today" is 14 Dec 2026. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T20:00:00Z"), ZoneId.of("Asia/Kolkata"));
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    @Mock
    private CertificationRepository repository;

    @Mock
    private FileStorageService fileStorage;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private CertificationService service;

    @BeforeEach
    void setUp() {
        service = new CertificationService(repository, fileStorage, userRepository, CLOCK);
    }

    private static CertificationRequest request(String name, LocalDate issued, LocalDate expires) {
        return new CertificationRequest(name, "Coursera", "ABC-123", "https://coursera.org/verify/ABC", issued, expires);
    }

    private Certification certification(long id, String name, LocalDate issued) {
        Certification certification = new Certification(sanika);
        ReflectionTestUtils.setField(certification, "id", id);
        certification.setName(name);
        certification.setIssueDate(issued);
        return certification;
    }

    private static StoredFile file(long id, String name) {
        StoredFile file = new StoredFile(null, name, "application/pdf", 1000);
        ReflectionTestUtils.setField(file, "id", id);
        return file;
    }

    @Test
    @DisplayName("expiry status (BR-18): none, active, expires soon from 60 days before, expired the day after")
    void expiryStatus() {
        assertThat(CertificationService.expiryStatus(null, TODAY)).isNull();
        assertThat(CertificationService.expiryStatus(TODAY.plusDays(61), TODAY)).isEqualTo(ExpiryStatus.ACTIVE);
        assertThat(CertificationService.expiryStatus(TODAY.plusDays(60), TODAY)).isEqualTo(ExpiryStatus.EXPIRES_SOON);
        assertThat(CertificationService.expiryStatus(TODAY, TODAY)).isEqualTo(ExpiryStatus.EXPIRES_SOON);
        assertThat(CertificationService.expiryStatus(TODAY.minusDays(1), TODAY)).isEqualTo(ExpiryStatus.EXPIRED);
    }

    @Test
    @DisplayName("create trims the text, turns blanks into empty fields and works out the status in India's time zone")
    void create() {
        when(repository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));

        CertificationResponse created = service.create(USER_ID, new CertificationRequest(
                "  AWS Cloud Practitioner ", " ", "  ", null, TODAY, TODAY.plusDays(30)));

        assertThat(created.name()).isEqualTo("AWS Cloud Practitioner");
        assertThat(created.provider()).isNull();
        assertThat(created.credentialId()).isNull();
        assertThat(created.issueDate()).isEqualTo(TODAY);
        assertThat(created.expiryStatus()).isEqualTo(ExpiryStatus.EXPIRES_SOON);
        assertThat(created.file()).isNull();
    }

    @Test
    @DisplayName("an issue date in the future and an expiry before the issue date are both reported")
    void dateRules() {
        assertThatThrownBy(() -> service.create(USER_ID, request("AWS", TODAY.plusDays(1), TODAY)))
                .isInstanceOfSatisfying(ValidationFailedException.class, error -> assertThat(error.getFieldErrors())
                        .extracting(e -> e.field() + ": " + e.message())
                        .containsExactly("issueDate: Issue date can't be in the future.",
                                "expiryDate: Expiry date can't be before the issue date."));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("a PAN in the credential ID is refused (BR-20)")
    void sensitiveCredentialId() {
        CertificationRequest withPan = new CertificationRequest("Tax course", null, "ABCPE1234F", null, null, null);

        assertThatThrownBy(() -> service.create(USER_ID, withPan))
                .isInstanceOfSatisfying(ValidationFailedException.class, error -> assertThat(error.getFieldErrors())
                        .extracting(e -> e.field())
                        .containsExactly("credentialId"));
    }

    @Test
    @DisplayName("the 51st certification is refused (BR-16)")
    void limit() {
        when(repository.countByUserId(USER_ID)).thenReturn(50L);

        assertThatThrownBy(() -> service.create(USER_ID, request("AWS", null, null)))
                .isInstanceOf(MyDetailsLimitReachedException.class)
                .hasMessage("You can keep up to 50 certifications. Delete one to add another.");
    }

    @Test
    @DisplayName("the list is newest issue date first, with undated ones last")
    void listOrder() {
        Certification old = certification(1L, "Old", LocalDate.of(2024, 5, 1));
        Certification undated = certification(2L, "Undated", null);
        Certification recent = certification(3L, "Recent", LocalDate.of(2026, 6, 1));
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(old, undated, recent));

        assertThat(service.list(USER_ID)).extracting(CertificationResponse::name)
                .containsExactly("Recent", "Old", "Undated");
    }

    @Test
    @DisplayName("attaching a file replaces the old one, and the old file is deleted afterwards")
    void attachReplaces() {
        Certification aws = certification(5L, "AWS", null);
        StoredFile oldFile = file(10L, "old.pdf");
        StoredFile newFile = file(11L, "new.png");
        aws.setFile(oldFile);
        MockMultipartFile upload = new MockMultipartFile("file", "new.png", "image/png", new byte[] {1});
        when(repository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.of(aws));
        when(fileStorage.storeCertificateFile(sanika, upload)).thenReturn(newFile);

        CertificationResponse result = service.attachFile(USER_ID, 5L, upload);

        assertThat(aws.getFile()).isSameAs(newFile);
        assertThat(result.file().originalFilename()).isEqualTo("new.png");
        InOrder order = inOrder(repository, fileStorage);
        order.verify(repository).flush();
        order.verify(fileStorage).delete(oldFile);
    }

    @Test
    @DisplayName("removing the file leaves the certification without one")
    void removeFile() {
        Certification aws = certification(5L, "AWS", null);
        StoredFile oldFile = file(10L, "old.pdf");
        aws.setFile(oldFile);
        when(repository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.of(aws));

        CertificationResponse result = service.removeFile(USER_ID, 5L);

        assertThat(result.file()).isNull();
        verify(fileStorage).delete(oldFile);
    }

    @Test
    @DisplayName("deleting a certification deletes its file too (BR-17)")
    void deleteRemovesFile() {
        Certification aws = certification(5L, "AWS", null);
        StoredFile oldFile = file(10L, "old.pdf");
        aws.setFile(oldFile);
        when(repository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.of(aws));

        service.delete(USER_ID, 5L);

        InOrder order = inOrder(repository, fileStorage);
        order.verify(repository).delete(aws);
        order.verify(repository).flush();
        order.verify(fileStorage).delete(oldFile);
    }

    @Test
    @DisplayName("asking for the file of a certification without one is a 404, and so is another user's")
    void fileNotFound() {
        when(repository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.of(certification(5L, "AWS", null)));
        when(repository.findByIdAndUserId(6L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getFile(USER_ID, 5L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("This certification has no file.");
        assertThatThrownBy(() -> service.getFile(USER_ID, 6L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Certification not found.");
    }
}
