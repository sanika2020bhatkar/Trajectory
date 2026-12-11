package com.trajectory.file;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.FileTooLargeException;
import com.trajectory.common.exception.UnsupportedFileTypeException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FileStorageServiceTest {

    private static final byte[] TINY_PDF = "%PDF-1.7\n1 0 obj << >> endobj\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    @Mock
    private StoredFileRepository fileRepository;

    @Mock
    private StoredFileDataRepository dataRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private FileStorageService service;

    @BeforeEach
    void setUp() {
        service = new FileStorageService(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf: saves a real PDF and its bytes under the same ID")
    void storesPdf() {
        when(fileRepository.save(any(StoredFile.class))).thenAnswer(call -> {
            StoredFile file = call.getArgument(0);
            ReflectionTestUtils.setField(file, "id", 42L);
            return file;
        });

        StoredFile stored = service.storePdf(sanika, upload("My Resume.pdf", TINY_PDF));

        assertThat(stored.getOriginalFilename()).isEqualTo("My Resume.pdf");
        assertThat(stored.getContentType()).isEqualTo("application/pdf");
        assertThat(stored.getSizeBytes()).isEqualTo(TINY_PDF.length);
        ArgumentCaptor<StoredFileData> data = ArgumentCaptor.forClass(StoredFileData.class);
        verify(dataRepository).save(data.capture());
        assertThat(data.getValue().getFileId()).isEqualTo(42L);
        assertThat(data.getValue().getData()).isEqualTo(TINY_PDF);
    }

    @Test
    @DisplayName("storePdf (BR-11): a file renamed to .pdf but not a PDF inside is rejected")
    void rejectsFakePdf() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};

        assertThatThrownBy(() -> service.storePdf(sanika, upload("photo.pdf", jpeg)))
                .isInstanceOf(UnsupportedFileTypeException.class)
                .hasMessage("Only PDF files are accepted.");
        verifyNoInteractions(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf (BR-11): a file over 2 MB is rejected")
    void rejectsLargeFile() {
        byte[] big = new byte[FileStorageService.MAX_FILE_BYTES + 1];
        System.arraycopy(TINY_PDF, 0, big, 0, TINY_PDF.length);

        assertThatThrownBy(() -> service.storePdf(sanika, upload("big.pdf", big)))
                .isInstanceOf(FileTooLargeException.class)
                .hasMessage("The file is larger than 2 MB.");
        verifyNoInteractions(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf (BR-11): exactly 2 MB is still allowed")
    void acceptsExactlyTwoMegabytes() {
        byte[] maxSize = new byte[FileStorageService.MAX_FILE_BYTES];
        System.arraycopy(TINY_PDF, 0, maxSize, 0, TINY_PDF.length);
        when(fileRepository.save(any(StoredFile.class))).thenAnswer(call -> call.getArgument(0));

        StoredFile stored = service.storePdf(sanika, upload("max.pdf", maxSize));

        assertThat(stored.getSizeBytes()).isEqualTo(FileStorageService.MAX_FILE_BYTES);
    }

    @Test
    @DisplayName("storePdf: an empty upload is a validation error on the file field")
    void rejectsEmptyFile() {
        assertThatThrownBy(() -> service.storePdf(sanika, upload("empty.pdf", new byte[0])))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors()).extracting(FieldErrorDetail::field).containsExactly("file"));
    }

    @Test
    @DisplayName("looksLikePdf: the %PDF- marker may come after a few leading bytes")
    void pdfMarkerMayBeOffset() {
        byte[] withPrefix = new byte[TINY_PDF.length + 3];
        Arrays.fill(withPrefix, 0, 3, (byte) ' ');
        System.arraycopy(TINY_PDF, 0, withPrefix, 3, TINY_PDF.length);

        assertThat(FileStorageService.looksLikePdf(withPrefix)).isTrue();
        assertThat(FileStorageService.looksLikePdf("hello".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(FileStorageService.looksLikePdf(new byte[0])).isFalse();
    }

    @Test
    @DisplayName("cleanFilename: keeps only the name, and makes sure it ends in .pdf")
    void cleansFilename() {
        assertThat(FileStorageService.cleanFilename("C:\\Users\\sanik\\Desktop\\Resume v2.pdf")).isEqualTo("Resume v2.pdf");
        assertThat(FileStorageService.cleanFilename("../../etc/passwd")).isEqualTo("passwd.pdf");
        assertThat(FileStorageService.cleanFilename(null)).isEqualTo("resume.pdf");
        assertThat(FileStorageService.cleanFilename("x".repeat(300) + ".pdf")).hasSize(255).endsWith(".pdf");
    }

    private static MockMultipartFile upload(String filename, byte[] bytes) {
        return new MockMultipartFile("file", filename, "application/pdf", bytes);
    }
}
