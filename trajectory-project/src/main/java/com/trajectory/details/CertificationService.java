package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.MyDetailsLimitReachedException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.details.CertificationResponse.FileInfo;
import com.trajectory.file.FileContent;
import com.trajectory.file.FileStorageService;
import com.trajectory.file.StoredFile;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Certifications and their files (FR-DET-03 to 05, BR-16 to BR-18, BR-20). Every lookup is scoped to the user. */
@Service
public class CertificationService {

    static final int MAX_CERTIFICATIONS = 50;
    static final int EXPIRES_SOON_DAYS = 60;

    /** Newest issue date first, no date last; then the most recently added. */
    private static final Comparator<Certification> NEWEST_FIRST = Comparator
            .comparing(Certification::getIssueDate, Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(Certification::getId, Comparator.reverseOrder());

    private final CertificationRepository repository;
    private final FileStorageService fileStorage;
    private final UserRepository userRepository;
    private final Clock clock;

    public CertificationService(CertificationRepository repository, FileStorageService fileStorage,
                                UserRepository userRepository, Clock clock) {
        this.repository = repository;
        this.fileStorage = fileStorage;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CertificationResponse> list(Long userId) {
        LocalDate today = LocalDate.now(clock);
        return repository.findAllByUserId(userId).stream()
                .sorted(NEWEST_FIRST)
                .map(certification -> toResponse(certification, today))
                .toList();
    }

    @Transactional
    public CertificationResponse create(Long userId, CertificationRequest request) {
        validate(request);
        if (repository.countByUserId(userId) >= MAX_CERTIFICATIONS) {
            throw new MyDetailsLimitReachedException("You can keep up to 50 certifications. Delete one to add another.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Certification certification = new Certification(user);
        apply(certification, request);
        return toResponse(repository.save(certification), LocalDate.now(clock));
    }

    /** Changes the details; the file stays as it is. */
    @Transactional
    public CertificationResponse update(Long userId, Long id, CertificationRequest request) {
        Certification certification = findOwned(userId, id);
        validate(request);
        apply(certification, request);
        return toResponse(certification, LocalDate.now(clock));
    }

    /** Deletes the certification and its file (BR-17). */
    @Transactional
    public void delete(Long userId, Long id) {
        Certification certification = findOwned(userId, id);
        StoredFile file = certification.getFile();
        repository.delete(certification);
        repository.flush();
        if (file != null) {
            fileStorage.delete(file);
        }
    }

    /** Attaches a file, replacing any earlier one (FR-DET-04, BR-17). */
    @Transactional
    public CertificationResponse attachFile(Long userId, Long id, MultipartFile upload) {
        Certification certification = findOwned(userId, id);
        StoredFile newFile = fileStorage.storeCertificateFile(certification.getUser(), upload);
        replaceFile(certification, newFile);
        return toResponse(certification, LocalDate.now(clock));
    }

    @Transactional
    public CertificationResponse removeFile(Long userId, Long id) {
        Certification certification = findOwned(userId, id);
        replaceFile(certification, null);
        return toResponse(certification, LocalDate.now(clock));
    }

    @Transactional(readOnly = true)
    public FileContent getFile(Long userId, Long id) {
        Certification certification = findOwned(userId, id);
        if (certification.getFile() == null) {
            throw new ResourceNotFoundException("This certification has no file.");
        }
        return fileStorage.load(certification.getFile());
    }

    /** "Expired" after the expiry date; "Expires soon" from 60 days before it (BR-18). */
    static ExpiryStatus expiryStatus(LocalDate expiryDate, LocalDate today) {
        if (expiryDate == null) {
            return null;
        }
        if (today.isAfter(expiryDate)) {
            return ExpiryStatus.EXPIRED;
        }
        if (!expiryDate.isAfter(today.plusDays(EXPIRES_SOON_DAYS))) {
            return ExpiryStatus.EXPIRES_SOON;
        }
        return ExpiryStatus.ACTIVE;
    }

    private void replaceFile(Certification certification, StoredFile newFile) {
        StoredFile oldFile = certification.getFile();
        certification.setFile(newFile);
        repository.flush(); // point at the new file before the old one goes
        if (oldFile != null) {
            fileStorage.delete(oldFile);
        }
    }

    private Certification findOwned(Long userId, Long id) {
        // Another user's certification looks exactly like a missing one (BR-01).
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Certification not found."));
    }

    /** Dates (SRS 6.7.1) and government IDs (BR-20); every problem is reported at once. */
    private void validate(CertificationRequest request) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        LocalDate today = LocalDate.now(clock);
        if (request.issueDate() != null && request.issueDate().isAfter(today)) {
            errors.add(new FieldErrorDetail("issueDate", "Issue date can't be in the future."));
        }
        if (request.issueDate() != null && request.expiryDate() != null
                && request.expiryDate().isBefore(request.issueDate())) {
            errors.add(new FieldErrorDetail("expiryDate", "Expiry date can't be before the issue date."));
        }
        SensitiveDataGuard.checkValue("name", request.name(), errors);
        SensitiveDataGuard.checkValue("provider", request.provider(), errors);
        SensitiveDataGuard.checkValue("credentialId", request.credentialId(), errors);
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    private static void apply(Certification certification, CertificationRequest request) {
        certification.setName(request.name().strip());
        certification.setProvider(blankToNull(request.provider()));
        certification.setCredentialId(blankToNull(request.credentialId()));
        certification.setCredentialUrl(blankToNull(request.credentialUrl()));
        certification.setIssueDate(request.issueDate());
        certification.setExpiryDate(request.expiryDate());
    }

    static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.strip();
    }

    private static CertificationResponse toResponse(Certification certification, LocalDate today) {
        StoredFile file = certification.getFile();
        FileInfo fileInfo = file == null ? null
                : new FileInfo(file.getOriginalFilename(), file.getContentType(), file.getSizeBytes(), file.getUploadedAt());
        return new CertificationResponse(
                certification.getId(),
                certification.getName(),
                certification.getProvider(),
                certification.getCredentialId(),
                certification.getCredentialUrl(),
                certification.getIssueDate(),
                certification.getExpiryDate(),
                expiryStatus(certification.getExpiryDate(), today),
                fileInfo,
                certification.getCreatedAt(),
                certification.getUpdatedAt());
    }
}
