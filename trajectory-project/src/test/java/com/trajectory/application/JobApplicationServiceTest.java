package com.trajectory.application;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.InvalidStatusTransitionException;
import com.trajectory.common.exception.PossibleDuplicateException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.file.StoredFile;
import com.trajectory.history.StatusHistoryService;
import com.trajectory.resume.Resume;
import com.trajectory.resume.ResumeVersion;
import com.trajectory.resume.ResumeVersionRepository;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static com.trajectory.application.ApplicationStatus.APPLIED;
import static com.trajectory.application.ApplicationStatus.HIRED;
import static com.trajectory.application.ApplicationStatus.INTERVIEW;
import static com.trajectory.application.ApplicationStatus.IN_PROGRESS;
import static com.trajectory.application.ApplicationStatus.NOT_SELECTED;
import static com.trajectory.application.ApplicationStatus.SAVED;
import static com.trajectory.application.ApplicationStatus.WITHDRAWN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JobApplicationServiceTest {

    private static final Long USER_ID = 1L;
    private static final Long APPLICATION_ID = 10L;
    private static final Long RESUME_VERSION_ID = 7L;

    // "Now" is frozen at 10 Nov 2026, 12:00 noon India time (06:30 UTC).
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Clock NOON_10_NOV_INDIA = Clock.fixed(Instant.parse("2026-11-10T06:30:00Z"), INDIA);
    private static final LocalDate TODAY = LocalDate.of(2026, 11, 10);

    @Mock
    private JobApplicationRepository applicationRepository;

    @Mock
    private StatusHistoryService historyService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ResumeVersionRepository resumeVersionRepository;

    private final StatusTransitionPolicy transitionPolicy = new StatusTransitionPolicy();

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");
    private final ResumeVersion techResumeV3 = resumeVersion("Tech Resume", 3, RESUME_VERSION_ID);

    private JobApplicationService service;

    @BeforeEach
    void setUp() {
        service = new JobApplicationService(applicationRepository, historyService, userRepository,
                transitionPolicy, resumeVersionRepository, NOON_10_NOV_INDIA);
        // Sanika's own "Tech Resume v3". Not every test reaches the lookup, so the stub is lenient.
        lenient().when(resumeVersionRepository.findByIdAndResumeUserId(RESUME_VERSION_ID, USER_ID))
                .thenReturn(Optional.of(techResumeV3));
    }

    // ---------- create ----------

    @Test
    @DisplayName("create: saves the application and its first history entry")
    void createSavesApplicationAndFirstHistoryEntry() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("  Acme Corp ", "Java Developer", APPLIED, LocalDate.of(2026, 10, 28)), false);

        assertThat(result.companyName()).isEqualTo("Acme Corp");
        assertThat(result.status()).isEqualTo(APPLIED);
        assertThat(result.allowedNextStatuses()).containsExactly(IN_PROGRESS, INTERVIEW, NOT_SELECTED, WITHDRAWN);
        verify(applicationRepository).save(any(JobApplication.class));
        verify(historyService).record(any(JobApplication.class), isNull(), eq(APPLIED), isNull());
    }

    @Test
    @DisplayName("create: status defaults to APPLIED when none is sent")
    void createDefaultsStatusToApplied() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("Acme Corp", "Java Developer", null, LocalDate.of(2026, 10, 28)), false);

        assertThat(result.status()).isEqualTo(APPLIED);
    }

    @Test
    @DisplayName("create (BR-03): date is required unless the status is SAVED")
    void createRejectsMissingDateWhenNotSaved() {
        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, null), false))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::field)
                                .containsExactly("applicationDate"));

        verify(applicationRepository, never()).save(any());
        verifyNoInteractions(historyService);
    }

    @Test
    @DisplayName("create (BR-03): a SAVED application needs no date")
    void createAllowsMissingDateWhenSaved() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("Acme Corp", "Java Developer", SAVED, null), false);

        assertThat(result.applicationDate()).isNull();
        assertThat(result.allowedNextStatuses()).containsExactly(APPLIED, WITHDRAWN);
    }

    @Test
    @DisplayName("create (BR-04): today's date is allowed")
    void createAllowsToday() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY), false);

        assertThat(result.applicationDate()).isEqualTo(TODAY);
    }

    @Test
    @DisplayName("create (BR-04): tomorrow's date is rejected")
    void createRejectsFutureDate() {
        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY.plusDays(1)), false))
                .isInstanceOf(ValidationFailedException.class);

        verify(applicationRepository, never()).save(any());
    }

    @Test
    @DisplayName("create (BR-04): 'today' is decided in India time, not UTC")
    void createUsesIndiaTimeForToday() {
        // 11 Nov, 01:30 in India, but still 10 Nov, 20:00 in UTC.
        Clock earlyMorningIndia = Clock.fixed(Instant.parse("2026-11-10T20:00:00Z"), INDIA);
        JobApplicationService serviceAtNight = new JobApplicationService(applicationRepository, historyService,
                userRepository, transitionPolicy, resumeVersionRepository, earlyMorningIndia);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = serviceAtNight.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, LocalDate.of(2026, 11, 11)), false);

        assertThat(result.applicationDate()).isEqualTo(LocalDate.of(2026, 11, 11));
    }

    @Test
    @DisplayName("create (BR-06): a possible duplicate is rejected and nothing is saved")
    void createRejectsPossibleDuplicate() {
        when(applicationRepository.existsDuplicate(eq(USER_ID), eq("Acme Corp"), eq("Java Developer"), anyCollection()))
                .thenReturn(true);

        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY), false))
                .isInstanceOf(PossibleDuplicateException.class)
                .hasMessage("You already have an active application for Java Developer at Acme Corp.");

        verify(applicationRepository, never()).save(any());
        verifyNoInteractions(historyService);
    }

    @Test
    @DisplayName("create (BR-06): allowDuplicate=true skips the duplicate check")
    void createWithAllowDuplicateSkipsCheck() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        service.create(USER_ID, request("Acme Corp", "Java Developer", APPLIED, TODAY), true);

        verify(applicationRepository, never()).existsDuplicate(any(), any(), any(), any());
        verify(applicationRepository).save(any(JobApplication.class));
    }

    // ---------- ownership ----------

    @Test
    @DisplayName("get: another user's application is reported as not found")
    void getOtherUsersApplicationThrowsNotFound() {
        Long rahulsId = 2L;
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, rahulsId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(rahulsId, APPLICATION_ID))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("delete: another user's application is not deleted")
    void deleteOtherUsersApplicationDeletesNothing() {
        Long rahulsId = 2L;
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, rahulsId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(rahulsId, APPLICATION_ID))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(applicationRepository, never()).delete(any(JobApplication.class));
    }

    // ---------- follow-up date (FR-APP-14) and "No response" (BR-23) ----------

    @Test
    @DisplayName("create: keeps the follow-up date")
    void createKeepsFollowUpDate() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        CreateApplicationRequest withFollowUp = new CreateApplicationRequest("Acme Corp", "Java Developer",
                null, null, null, null, null, null, null, LocalDate.of(2026, 11, 3), APPLIED, null,
                RESUME_VERSION_ID, LocalDate.of(2026, 11, 17));

        ApplicationDetail result = service.create(USER_ID, withFollowUp, false);

        assertThat(result.followUpDate()).isEqualTo(LocalDate.of(2026, 11, 17));
    }

    @Test
    @DisplayName("setFollowUp: sets a date, then clears it, without a history entry")
    void setFollowUpSetsAndClears() {
        JobApplication application = applicationWithStatus(APPLIED, LocalDate.of(2026, 11, 3));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail set = service.setFollowUp(USER_ID, APPLICATION_ID,
                new FollowUpRequest(LocalDate.of(2026, 11, 17)));
        assertThat(set.followUpDate()).isEqualTo(LocalDate.of(2026, 11, 17));

        ApplicationDetail cleared = service.setFollowUp(USER_ID, APPLICATION_ID, new FollowUpRequest(null));
        assertThat(cleared.followUpDate()).isNull();
        assertThat(application.getFollowUpDate()).isNull();
        verifyNoInteractions(historyService);
    }

    @Test
    @DisplayName("setFollowUp: another user's application is reported as not found")
    void setFollowUpOtherUsersApplicationThrowsNotFound() {
        Long rahulsId = 2L;
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, rahulsId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.setFollowUp(rahulsId, APPLICATION_ID,
                new FollowUpRequest(LocalDate.of(2026, 11, 17))))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("get (BR-23): Applied 21 days ago is flagged 'No response'; 20 days ago is not")
    void getFlagsNoResponseAfter21Days() {
        // Today in these tests is 10 Nov 2026.
        JobApplication old = applicationWithStatus(APPLIED, LocalDate.of(2026, 10, 20));
        JobApplication recent = applicationWithStatus(APPLIED, LocalDate.of(2026, 10, 21));
        when(applicationRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(old));
        when(applicationRepository.findByIdAndUserId(2L, USER_ID)).thenReturn(Optional.of(recent));

        assertThat(service.get(USER_ID, 1L).noResponse()).isTrue();
        assertThat(service.get(USER_ID, 2L).noResponse()).isFalse();
    }

    // ---------- changeStatus ----------

    @Test
    @DisplayName("changeStatus: a valid move updates the status and records history")
    void changeStatusValidMoveRecordsHistory() {
        JobApplication application = applicationWithStatus(APPLIED, LocalDate.of(2026, 10, 28));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(INTERVIEW, "  HR call scheduled  ", null, null));

        assertThat(result.status()).isEqualTo(INTERVIEW);
        verify(historyService).record(application, APPLIED, INTERVIEW, "HR call scheduled");
        verify(applicationRepository).saveAndFlush(application);
    }

    @Test
    @DisplayName("changeStatus (BR-05): an illegal move is rejected and nothing is saved")
    void changeStatusIllegalMoveIsRejected() {
        JobApplication application = applicationWithStatus(APPLIED, LocalDate.of(2026, 10, 28));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(HIRED, null, null, null)))
                .isInstanceOf(InvalidStatusTransitionException.class)
                .hasMessage("Cannot change status from Applied to Hired.");

        assertThat(application.getStatus()).isEqualTo(APPLIED);
        verifyNoInteractions(historyService);
        verify(applicationRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("changeStatus (BR-03): SAVED to APPLIED without a date uses today")
    void changeStatusSavedToAppliedSetsToday() {
        JobApplication application = applicationWithStatus(SAVED, null);
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(APPLIED, null, null, RESUME_VERSION_ID));

        assertThat(result.applicationDate()).isEqualTo(TODAY);
    }

    // ---------- resume versions (BR-12, FR-RES-11) ----------

    @Test
    @DisplayName("create (BR-12): links the chosen resume version and shows it in the details")
    void createLinksResumeVersion() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY), false);

        assertThat(result.resume()).isNotNull();
        assertThat(result.resume().resumeName()).isEqualTo("Tech Resume");
        assertThat(result.resume().versionNumber()).isEqualTo(3);
        assertThat(result.resume().versionId()).isEqualTo(RESUME_VERSION_ID);
    }

    @Test
    @DisplayName("create (BR-12): any status except SAVED needs a resume version")
    void createRequiresResumeUnlessSaved() {
        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY, null), false))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::field)
                                .containsExactly("resumeVersionId"));
        verify(applicationRepository, never()).save(any());
    }

    @Test
    @DisplayName("create (BR-12): a SAVED application may have no resume yet")
    void createSavedWithoutResume() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID,
                request("Acme Corp", "Java Developer", SAVED, null, null), false);

        assertThat(result.resume()).isNull();
    }

    @Test
    @DisplayName("create (BR-12): another user's resume version is rejected on its field")
    void createRejectsSomeoneElsesResume() {
        Long rahulsVersionId = 99L;
        when(resumeVersionRepository.findByIdAndResumeUserId(rahulsVersionId, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, TODAY, rahulsVersionId), false))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::message)
                                .containsExactly("Choose one of your resumes."));
    }

    @Test
    @DisplayName("create: a missing date and a missing resume are reported together")
    void createReportsDateAndResumeTogether() {
        assertThatThrownBy(() -> service.create(USER_ID,
                request("Acme Corp", "Java Developer", APPLIED, null, null), false))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::field)
                                .containsExactly("applicationDate", "resumeVersionId"));
    }

    @Test
    @DisplayName("update (BR-14): an application whose version was deleted must get a new one")
    void updateRequiresResumeUnlessSaved() {
        JobApplication application = applicationWithStatus(INTERVIEW, LocalDate.of(2026, 10, 28));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> service.update(USER_ID, APPLICATION_ID,
                updateRequest(LocalDate.of(2026, 10, 28), null)))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::field)
                                .containsExactly("resumeVersionId"));
        verify(applicationRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("update: changes the linked resume version")
    void updateChangesResume() {
        JobApplication application = applicationWithStatus(INTERVIEW, LocalDate.of(2026, 10, 28));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.update(USER_ID, APPLICATION_ID,
                updateRequest(LocalDate.of(2026, 10, 28), RESUME_VERSION_ID));

        assertThat(result.resume().versionId()).isEqualTo(RESUME_VERSION_ID);
    }

    @Test
    @DisplayName("changeStatus (FR-RES-11): SAVED to APPLIED without any resume is rejected")
    void savedToAppliedNeedsResume() {
        JobApplication application = applicationWithStatus(SAVED, null);
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(APPLIED, null, null, null)))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors())
                                .extracting(FieldErrorDetail::field)
                                .containsExactly("resumeVersionId"));
        assertThat(application.getStatus()).isEqualTo(SAVED);
        verifyNoInteractions(historyService);
    }

    @Test
    @DisplayName("changeStatus (FR-RES-11): SAVED to APPLIED keeps a resume chosen earlier")
    void savedToAppliedKeepsExistingResume() {
        JobApplication application = applicationWithStatus(SAVED, null);
        application.setResumeVersion(techResumeV3);
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(APPLIED, null, null, null));

        assertThat(result.status()).isEqualTo(APPLIED);
        assertThat(result.resume().versionId()).isEqualTo(RESUME_VERSION_ID);
    }

    @Test
    @DisplayName("changeStatus: other moves don't need a resume (e.g. an old application whose version was deleted)")
    void otherMovesDontNeedResume() {
        JobApplication application = applicationWithStatus(APPLIED, LocalDate.of(2026, 10, 28));
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.changeStatus(USER_ID, APPLICATION_ID,
                new ChangeStatusRequest(INTERVIEW, null, null, null));

        assertThat(result.status()).isEqualTo(INTERVIEW);
        assertThat(result.resume()).isNull();
    }

    // ---------- job source "Other" (BR-15) ----------

    @Test
    @DisplayName("create (BR-15): OTHER keeps the typed text, trimmed")
    void createKeepsOtherText() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID, requestWithSource(JobSource.OTHER, "  Alumni newsletter "), false);

        assertThat(result.jobSource()).isEqualTo(JobSource.OTHER);
        assertThat(result.jobSourceOther()).isEqualTo("Alumni newsletter");
    }

    @Test
    @DisplayName("create (BR-15): blank text for OTHER is stored as null")
    void createStoresBlankOtherTextAsNull() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID, requestWithSource(JobSource.OTHER, "   "), false);

        assertThat(result.jobSource()).isEqualTo(JobSource.OTHER);
        assertThat(result.jobSourceOther()).isNull();
    }

    @Test
    @DisplayName("create (BR-15): any other source drops the text")
    void createDropsOtherTextForOtherSources() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));

        ApplicationDetail result = service.create(USER_ID, requestWithSource(JobSource.INTERNSHALA, "Alumni newsletter"), false);

        assertThat(result.jobSource()).isEqualTo(JobSource.INTERNSHALA);
        assertThat(result.jobSourceOther()).isNull();
    }

    @Test
    @DisplayName("update (BR-15): switching from OTHER to another source clears the text")
    void updateClearsOtherTextWhenSourceChanges() {
        JobApplication application = applicationWithStatus(INTERVIEW, LocalDate.of(2026, 10, 28));
        application.setJobSource(JobSource.OTHER);
        application.setJobSourceOther("Alumni newsletter");
        when(applicationRepository.findByIdAndUserId(APPLICATION_ID, USER_ID)).thenReturn(Optional.of(application));

        ApplicationDetail result = service.update(USER_ID, APPLICATION_ID, updateWithSource(JobSource.REFERRAL, "Alumni newsletter"));

        assertThat(result.jobSource()).isEqualTo(JobSource.REFERRAL);
        assertThat(result.jobSourceOther()).isNull();
    }

    // ---------- location suggestions (FR-APP-12) ----------

    @Test
    @DisplayName("recentLocations: one entry per place, ignoring case, most recent first")
    void recentLocationsRemovesDuplicatesKeepingOrder() {
        when(applicationRepository.findRecentLocations(eq(USER_ID), any()))
                .thenReturn(List.of("Pune", "Bengaluru", "pune", "Remote", "BENGALURU", " Mumbai "));

        assertThat(service.recentLocations(USER_ID)).containsExactly("Pune", "Bengaluru", "Remote", "Mumbai");
    }

    @Test
    @DisplayName("recentLocations: at most 20 places")
    void recentLocationsReturnsAtMostTwenty() {
        List<String> many = java.util.stream.IntStream.rangeClosed(1, 30).mapToObj(i -> "City " + i).toList();
        when(applicationRepository.findRecentLocations(eq(USER_ID), any())).thenReturn(many);

        assertThat(service.recentLocations(USER_ID)).hasSize(20).startsWith("City 1").endsWith("City 20");
    }

    // ---------- helpers ----------

    private static CreateApplicationRequest request(String companyName, String jobTitle,
                                                    ApplicationStatus status, LocalDate applicationDate) {
        return request(companyName, jobTitle, status, applicationDate, RESUME_VERSION_ID);
    }

    private static CreateApplicationRequest request(String companyName, String jobTitle, ApplicationStatus status,
                                                    LocalDate applicationDate, Long resumeVersionId) {
        return new CreateApplicationRequest(companyName, jobTitle, null, null, null,
                null, null, null, null, applicationDate, status, null, resumeVersionId, null);
    }

    private static CreateApplicationRequest requestWithSource(JobSource source, String otherText) {
        return new CreateApplicationRequest("Acme Corp", "Java Developer", null, null, null,
                null, source, otherText, null, LocalDate.of(2026, 10, 28), APPLIED, null, RESUME_VERSION_ID, null);
    }

    private static UpdateApplicationRequest updateWithSource(JobSource source, String otherText) {
        return new UpdateApplicationRequest("Acme Corp", "Java Developer", null, null, null,
                null, source, otherText, null, LocalDate.of(2026, 10, 28), null, RESUME_VERSION_ID, null);
    }

    private static UpdateApplicationRequest updateRequest(LocalDate applicationDate, Long resumeVersionId) {
        return new UpdateApplicationRequest("Acme Corp", "Java Developer", null, null, null,
                null, null, null, null, applicationDate, null, resumeVersionId, null);
    }

    private ResumeVersion resumeVersion(String resumeName, int number, Long versionId) {
        Resume resume = new Resume(sanika, resumeName);
        ReflectionTestUtils.setField(resume, "id", 2L);
        StoredFile file = new StoredFile(sanika, "Sanika_Tech_v" + number + ".pdf", "application/pdf", 1234);
        ResumeVersion version = new ResumeVersion(resume, number, file);
        ReflectionTestUtils.setField(version, "id", versionId);
        return version;
    }

    private JobApplication applicationWithStatus(ApplicationStatus status, LocalDate applicationDate) {
        JobApplication application = new JobApplication(sanika, "Acme Corp", "Java Developer", status);
        application.setApplicationDate(applicationDate);
        return application;
    }
}