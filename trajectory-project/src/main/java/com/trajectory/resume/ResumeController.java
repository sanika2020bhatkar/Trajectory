package com.trajectory.resume;

import com.trajectory.file.FileContent;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    @GetMapping
    public List<ResumeResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return resumeService.list(userId(jwt));
    }

    /** Both parts are optional here so the service can report a missing name and file together. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeResponse> create(@AuthenticationPrincipal Jwt jwt,
                                                 @RequestParam(required = false) String name,
                                                 @RequestPart(required = false) MultipartFile file) {
        ResumeResponse created = resumeService.create(userId(jwt), name, file);
        return ResponseEntity.created(URI.create("/api/resumes/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public ResumeResponse rename(@AuthenticationPrincipal Jwt jwt,
                                 @PathVariable Long id,
                                 @Valid @RequestBody RenameResumeRequest request) {
        return resumeService.rename(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        resumeService.deleteResume(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/{id}/versions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeResponse> addVersion(@AuthenticationPrincipal Jwt jwt,
                                                     @PathVariable Long id,
                                                     @RequestPart(required = false) MultipartFile file) {
        ResumeResponse updated = resumeService.addVersion(userId(jwt), id, file);
        return ResponseEntity.created(URI.create("/api/resumes/" + id)).body(updated);
    }

    @DeleteMapping("/{id}/versions/{versionId}")
    public ResponseEntity<Void> deleteVersion(@AuthenticationPrincipal Jwt jwt,
                                              @PathVariable Long id,
                                              @PathVariable Long versionId) {
        resumeService.deleteVersion(userId(jwt), id, versionId);
        return ResponseEntity.noContent().build();
    }

    /** The PDF itself. "inline" lets the browser show it; the frontend can still save it. */
    @GetMapping("/{id}/versions/{versionId}/file")
    public ResponseEntity<byte[]> file(@AuthenticationPrincipal Jwt jwt,
                                       @PathVariable Long id,
                                       @PathVariable Long versionId) {
        FileContent file = resumeService.getVersionFile(userId(jwt), id, versionId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(file.filename(), StandardCharsets.UTF_8)
                        .build()
                        .toString())
                .body(file.data());
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
