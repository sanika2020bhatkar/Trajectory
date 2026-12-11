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
import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Resumes and their versions (SRS 6.6, BR-10 to BR-14). Every lookup is scoped to the user. */
@Service
public class ResumeService {

    static final int MAX_RESUMES = 10;
    static final int MAX_VERSIONS = 10;
    static final int MAX_NAME_LENGTH = 100;

    private final ResumeRepository resumeRepository;
    private final ResumeVersionRepository versionRepository;
    private final FileStorageService fileStorage;
    private final UserRepository userRepository;

    public ResumeService(ResumeRepository resumeRepository,
                         ResumeVersionRepository versionRepository,
                         FileStorageService fileStorage,
                         UserRepository userRepository) {
        this.resumeRepository = resumeRepository;
        this.versionRepository = versionRepository;
        this.fileStorage = fileStorage;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ResumeResponse> list(Long userId) {
        Map<Long, Long> usage = usageByVersion(userId);
        return resumeRepository.findAllByUserIdOrderByUpdatedAtDescIdDesc(userId).stream()
                .map(resume -> toResponse(resume, usage))
                .toList();
    }

    /** Creates a resume and saves the upload as version 1 (FR-RES-02). */
    @Transactional
    public ResumeResponse create(Long userId, String name, MultipartFile file) {
        String cleanName = validateNameAndFile(name, file);
        if (resumeRepository.countByUserId(userId) >= MAX_RESUMES) {
            throw new ResumeLimitReachedException("You can keep up to 10 resumes. Delete one to add another.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        StoredFile stored = fileStorage.storePdf(user, file);

        Resume resume = resumeRepository.save(new Resume(user, cleanName));
        ResumeVersion version = versionRepository.save(new ResumeVersion(resume, resume.nextVersionNumber(), stored));
        resume.getVersions().addFirst(version);
        return toResponse(resume, Map.of()); // a brand-new resume isn't used by any application yet
    }

    /** Adds the next version of an existing resume. Older versions are kept (FR-RES-03). */
    @Transactional
    public ResumeResponse addVersion(Long userId, Long resumeId, MultipartFile file) {
        Resume resume = findOwnedResume(userId, resumeId);
        if (versionRepository.countByResumeId(resumeId) >= MAX_VERSIONS) {
            throw new ResumeLimitReachedException("This resume already has 10 versions. Delete an old one to add another.");
        }

        // Load the existing versions first. Loaded after saving, the list would already contain
        // the new version, and adding it below would show it twice.
        Hibernate.initialize(resume.getVersions());

        StoredFile stored = fileStorage.storePdf(resume.getUser(), file);
        ResumeVersion version = versionRepository.save(new ResumeVersion(resume, resume.nextVersionNumber(), stored));
        resume.getVersions().addFirst(version);
        return toResponse(resume, usageByVersion(userId));
    }

    @Transactional
    public ResumeResponse rename(Long userId, Long resumeId, RenameResumeRequest request) {
        Resume resume = findOwnedResume(userId, resumeId);
        resume.setName(request.name().strip());
        return toResponse(resume, usageByVersion(userId));
    }

    /** Deletes a resume and every version's file (FR-RES-07). Applications are never deleted (BR-14). */
    @Transactional
    public void deleteResume(Long userId, Long resumeId) {
        Resume resume = findOwnedResume(userId, resumeId);
        for (ResumeVersion version : List.copyOf(resume.getVersions())) {
            deleteVersionAndFile(version);
        }
        resume.getVersions().clear();
        resumeRepository.delete(resume);
    }

    /** Deletes one version. Deleting the only version deletes the whole resume. */
    @Transactional
    public void deleteVersion(Long userId, Long resumeId, Long versionId) {
        Resume resume = findOwnedResume(userId, resumeId);
        ResumeVersion version = findVersion(resume, versionId);
        if (versionRepository.countByResumeId(resumeId) <= 1) {
            deleteResume(userId, resumeId);
            return;
        }
        resume.getVersions().remove(version);
        deleteVersionAndFile(version);
    }

    @Transactional(readOnly = true)
    public FileContent getVersionFile(Long userId, Long resumeId, Long versionId) {
        Resume resume = findOwnedResume(userId, resumeId);
        ResumeVersion version = findVersion(resume, versionId);
        return fileStorage.load(version.getFile());
    }

    private Resume findOwnedResume(Long userId, Long resumeId) {
        // Another user's resume looks exactly like a missing one (BR-01).
        return resumeRepository.findByIdAndUserId(resumeId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found."));
    }

    private ResumeVersion findVersion(Resume resume, Long versionId) {
        return versionRepository.findByIdAndResumeId(versionId, resume.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume version not found."));
    }

    private void deleteVersionAndFile(ResumeVersion version) {
        StoredFile file = version.getFile();
        versionRepository.delete(version);
        versionRepository.flush();
        fileStorage.delete(file);
    }

    /** Checks both fields together, so the form can show every problem at once. */
    private static String validateNameAndFile(String name, MultipartFile file) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        String cleanName = name == null ? "" : name.strip();
        if (cleanName.isEmpty()) {
            errors.add(new FieldErrorDetail("name", "Resume name is required."));
        } else if (cleanName.length() > MAX_NAME_LENGTH) {
            errors.add(new FieldErrorDetail("name", "Resume name must be at most 100 characters."));
        }
        if (file == null || file.isEmpty()) {
            errors.add(new FieldErrorDetail("file", "Choose a PDF file to upload."));
        }
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
        return cleanName;
    }

    /** Version ID → how many of the user's applications use it (FR-RES-04). */
    private Map<Long, Long> usageByVersion(Long userId) {
        return versionRepository.countUsageByUser(userId).stream()
                .collect(Collectors.toMap(VersionUsage::versionId, VersionUsage::applicationCount));
    }

    private ResumeResponse toResponse(Resume resume, Map<Long, Long> usage) {
        List<ResumeVersionResponse> versions = resume.getVersions().stream()
                .map(version -> new ResumeVersionResponse(
                        version.getId(),
                        version.getVersionNumber(),
                        version.getFile().getOriginalFilename(),
                        version.getFile().getSizeBytes(),
                        version.getFile().getUploadedAt(),
                        usage.getOrDefault(version.getId(), 0L)))
                .toList();
        return new ResumeResponse(resume.getId(), resume.getName(), resume.getCreatedAt(), versions);
    }
}
