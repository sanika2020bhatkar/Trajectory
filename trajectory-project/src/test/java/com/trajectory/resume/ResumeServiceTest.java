package com.trajectory.resume;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ResumeLimitReachedException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.file.FileContent;
import com.trajectory.file.FileStorageService;
import com.trajectory.file.StoredFile;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResumeServiceTest {

    private static final Long USER_ID = 1L;
    private static final Long RESUME_ID = 5L;
    private static final MockMultipartFile PDF =
            new MockMultipartFile("file", "Sanika_Tech.pdf", "application/pdf", "%PDF-1.7 ...".getBytes());

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private ResumeVersionRepository versionRepository;

    @Mock
    private FileStorageService fileStorage;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");
    private final AtomicLong ids = new AtomicLong(100);

    private ResumeService service;

    @BeforeEach
    void setUp() {
        service = new ResumeService(resumeRepository, versionRepository, fileStorage, userRepository);
    }

    // ---------- create ----------

    @Test
    @DisplayName("create (FR-RES-02): saves the resume with the upload as version 1")
    void createSavesVersionOne() {
        when(resumeRepository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(fileStorage.storePdf(sanika, PDF)).thenReturn(storedFile("Sanika_Tech.pdf"));
        when(resumeRepository.save(any(Resume.class))).thenAnswer(call -> withId(call.getArgument(0)));
        when(versionRepository.save(any(ResumeVersion.class))).thenAnswer(call -> withId(call.getArgument(0)));

        ResumeResponse result = service.create(USER_ID, "  Tech Resume ", PDF);

        assertThat(result.name()).isEqualTo("Tech Resume");
        assertThat(result.versions()).hasSize(1);
        assertThat(result.versions().getFirst().versionNumber()).isEqualTo(1);
        assertThat(result.versions().getFirst().originalFilename()).isEqualTo("Sanika_Tech.pdf");
    }

    @Test
    @DisplayName("create: a missing name and a missing file are both reported at once")
    void createReportsAllMissingFields() {
        assertThatThrownBy(() -> service.create(USER_ID, "   ", null))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors()).extracting(FieldErrorDetail::field)
                                .containsExactly("name", "file"));
        verifyNoInteractions(fileStorage);
    }

    @Test
    @DisplayName("create: a name over 100 characters is rejected")
    void createRejectsLongName() {
        assertThatThrownBy(() -> service.create(USER_ID, "x".repeat(101), PDF))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors()).extracting(FieldErrorDetail::field).containsExactly("name"));
    }

    @Test
    @DisplayName("create (BR-10): an 11th resume is refused before anything is stored")
    void createRefusesEleventhResume() {
        when(resumeRepository.countByUserId(USER_ID)).thenReturn(10L);

        assertThatThrownBy(() -> service.create(USER_ID, "Marketing Resume", PDF))
                .isInstanceOf(ResumeLimitReachedException.class)
                .hasMessage("You can keep up to 10 resumes. Delete one to add another.");
        verifyNoInteractions(fileStorage);
    }

    // ---------- addVersion ----------

    @Test
    @DisplayName("addVersion (BR-13): numbers continue from the highest ever given, even after deletes")
    void addVersionNeverReusesNumbers() {
        Resume resume = resume("Tech Resume");
        ReflectionTestUtils.setField(resume, "lastVersionNumber", 3); // v3 existed, then was deleted
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));
        when(versionRepository.countByResumeId(RESUME_ID)).thenReturn(2L);
        when(fileStorage.storePdf(sanika, PDF)).thenReturn(storedFile("Sanika_Tech_v4.pdf"));
        when(versionRepository.save(any(ResumeVersion.class))).thenAnswer(call -> withId(call.getArgument(0)));

        ResumeResponse result = service.addVersion(USER_ID, RESUME_ID, PDF);

        assertThat(result.versions().getFirst().versionNumber()).isEqualTo(4);
    }

    @Test
    @DisplayName("addVersion (BR-10): an 11th version is refused")
    void addVersionRefusesEleventhVersion() {
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume("Tech Resume")));
        when(versionRepository.countByResumeId(RESUME_ID)).thenReturn(10L);

        assertThatThrownBy(() -> service.addVersion(USER_ID, RESUME_ID, PDF))
                .isInstanceOf(ResumeLimitReachedException.class)
                .hasMessage("This resume already has 10 versions. Delete an old one to add another.");
        verifyNoInteractions(fileStorage);
    }

    @Test
    @DisplayName("addVersion (BR-01): another user's resume is reported as not found")
    void addVersionToSomeoneElsesResumeIsNotFound() {
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.addVersion(USER_ID, RESUME_ID, PDF))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(fileStorage);
    }

    // ---------- list ----------

    @Test
    @DisplayName("list (FR-RES-04): shows how many applications use each version")
    void listCountsApplicationsPerVersion() {
        Resume resume = resume("Tech Resume");
        ResumeVersion v1 = version(resume, 1);
        ResumeVersion v2 = version(resume, 2);
        when(resumeRepository.findAllByUserIdOrderByUpdatedAtDescIdDesc(USER_ID)).thenReturn(java.util.List.of(resume));
        when(versionRepository.countUsageByUser(USER_ID)).thenReturn(java.util.List.of(new VersionUsage(v2.getId(), 4L)));

        ResumeResponse result = service.list(USER_ID).getFirst();

        assertThat(result.versions()).extracting(ResumeVersionResponse::versionNumber).containsExactly(2, 1);
        assertThat(result.versions()).extracting(ResumeVersionResponse::applicationCount).containsExactly(4L, 0L);
        assertThat(v1.getId()).isNotNull();
    }

    // ---------- rename ----------

    @Test
    @DisplayName("rename (FR-RES-06): saves the trimmed new name")
    void renameTrimsName() {
        Resume resume = resume("Tech Resume");
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));

        ResumeResponse result = service.rename(USER_ID, RESUME_ID, new RenameResumeRequest("  Software Resume "));

        assertThat(result.name()).isEqualTo("Software Resume");
    }

    // ---------- delete ----------

    @Test
    @DisplayName("deleteVersion (FR-RES-07): removes one version and its file, keeping the resume")
    void deleteVersionKeepsResume() {
        Resume resume = resume("Tech Resume");
        ResumeVersion v1 = version(resume, 1);
        ResumeVersion v2 = version(resume, 2);
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));
        when(versionRepository.findByIdAndResumeId(v1.getId(), RESUME_ID)).thenReturn(Optional.of(v1));
        when(versionRepository.countByResumeId(RESUME_ID)).thenReturn(2L);

        service.deleteVersion(USER_ID, RESUME_ID, v1.getId());

        verify(versionRepository).delete(v1);
        verify(fileStorage).delete(v1.getFile());
        verify(resumeRepository, never()).delete(any(Resume.class));
        assertThat(resume.getVersions()).containsExactly(v2);
    }

    @Test
    @DisplayName("deleteVersion: deleting the only version deletes the whole resume")
    void deletingOnlyVersionDeletesResume() {
        Resume resume = resume("Tech Resume");
        ResumeVersion only = version(resume, 1);
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));
        when(versionRepository.findByIdAndResumeId(only.getId(), RESUME_ID)).thenReturn(Optional.of(only));
        when(versionRepository.countByResumeId(RESUME_ID)).thenReturn(1L);

        service.deleteVersion(USER_ID, RESUME_ID, only.getId());

        verify(fileStorage).delete(only.getFile());
        verify(resumeRepository).delete(resume);
    }

    @Test
    @DisplayName("deleteResume (FR-RES-07): deletes every version's file, then the resume")
    void deleteResumeDeletesAllFiles() {
        Resume resume = resume("Tech Resume");
        ResumeVersion v1 = version(resume, 1);
        ResumeVersion v2 = version(resume, 2);
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));

        service.deleteResume(USER_ID, RESUME_ID);

        verify(fileStorage).delete(v1.getFile());
        verify(fileStorage).delete(v2.getFile());
        verify(resumeRepository).delete(resume);
    }

    // ---------- file ----------

    @Test
    @DisplayName("getVersionFile (BR-01): another user's version is reported as not found")
    void someoneElsesFileIsNotFound() {
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getVersionFile(USER_ID, RESUME_ID, 9L))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(fileStorage, never()).load(any());
    }

    @Test
    @DisplayName("getVersionFile: a version of a different resume is reported as not found")
    void versionOfAnotherResumeIsNotFound() {
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume("Tech Resume")));
        when(versionRepository.findByIdAndResumeId(anyLong(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getVersionFile(USER_ID, RESUME_ID, 9L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Resume version not found.");
    }

    @Test
    @DisplayName("getVersionFile: returns the stored PDF")
    void returnsFile() {
        Resume resume = resume("Tech Resume");
        ResumeVersion v1 = version(resume, 1);
        FileContent content = new FileContent("Sanika_Tech.pdf", "application/pdf", "%PDF-1.7 ...".getBytes());
        when(resumeRepository.findByIdAndUserId(RESUME_ID, USER_ID)).thenReturn(Optional.of(resume));
        when(versionRepository.findByIdAndResumeId(v1.getId(), RESUME_ID)).thenReturn(Optional.of(v1));
        when(fileStorage.load(v1.getFile())).thenReturn(content);

        assertThat(service.getVersionFile(USER_ID, RESUME_ID, v1.getId())).isEqualTo(content);
    }

    // ---------- helpers ----------

    private Resume resume(String name) {
        Resume resume = new Resume(sanika, name);
        ReflectionTestUtils.setField(resume, "id", RESUME_ID);
        return resume;
    }

    /** Builds a saved version and adds it to the resume's list (newest first), as the database would. */
    private ResumeVersion version(Resume resume, int number) {
        ReflectionTestUtils.setField(resume, "lastVersionNumber", number);
        ResumeVersion version = withId(new ResumeVersion(resume, number, storedFile("v" + number + ".pdf")));
        resume.getVersions().addFirst(version);
        return version;
    }

    private StoredFile storedFile(String filename) {
        return withId(new StoredFile(sanika, filename, "application/pdf", 1234));
    }

    private <T> T withId(T entity) {
        ReflectionTestUtils.setField(entity, "id", ids.incrementAndGet());
        return entity;
    }
}
