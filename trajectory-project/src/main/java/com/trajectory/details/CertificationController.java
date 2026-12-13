package com.trajectory.details;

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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** My Details: certifications and their files (api-design.md 10.2). */
@RestController
@RequestMapping("/api/details/certifications")
public class CertificationController {

    private final CertificationService service;

    public CertificationController(CertificationService service) {
        this.service = service;
    }

    @GetMapping
    public List<CertificationResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(userId(jwt));
    }

    @PostMapping
    public ResponseEntity<CertificationResponse> create(@AuthenticationPrincipal Jwt jwt,
                                                        @Valid @RequestBody CertificationRequest request) {
        CertificationResponse created = service.create(userId(jwt), request);
        return ResponseEntity.created(URI.create("/api/details/certifications/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public CertificationResponse update(@AuthenticationPrincipal Jwt jwt,
                                        @PathVariable Long id,
                                        @Valid @RequestBody CertificationRequest request) {
        return service.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping(path = "/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CertificationResponse attachFile(@AuthenticationPrincipal Jwt jwt,
                                            @PathVariable Long id,
                                            @RequestPart(required = false) MultipartFile file) {
        return service.attachFile(userId(jwt), id, file);
    }

    @DeleteMapping("/{id}/file")
    public CertificationResponse removeFile(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.removeFile(userId(jwt), id);
    }

    /** The file itself. "inline" lets the browser show it; the frontend can still save it. */
    @GetMapping("/{id}/file")
    public ResponseEntity<byte[]> file(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        FileContent file = service.getFile(userId(jwt), id);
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
