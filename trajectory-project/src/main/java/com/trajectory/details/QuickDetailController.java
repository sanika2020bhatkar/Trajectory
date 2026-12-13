package com.trajectory.details;

import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

/** My Details: quick details (api-design.md 10.1). */
@RestController
@RequestMapping("/api/details/quick")
public class QuickDetailController {

    private final QuickDetailService service;

    public QuickDetailController(QuickDetailService service) {
        this.service = service;
    }

    @GetMapping
    public List<QuickDetailResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(userId(jwt));
    }

    @PostMapping
    public ResponseEntity<QuickDetailResponse> create(@AuthenticationPrincipal Jwt jwt,
                                                      @Valid @RequestBody QuickDetailRequest request) {
        QuickDetailResponse created = service.create(userId(jwt), request);
        return ResponseEntity.created(URI.create("/api/details/quick/" + created.id())).body(created);
    }

    /** Declared before "/{id}" for readability; Spring always prefers the fixed path "/order" anyway. */
    @PutMapping("/order")
    public List<QuickDetailResponse> reorder(@AuthenticationPrincipal Jwt jwt,
                                             @Valid @RequestBody QuickDetailOrderRequest request) {
        return service.reorder(userId(jwt), request);
    }

    @PutMapping("/{id}")
    public QuickDetailResponse update(@AuthenticationPrincipal Jwt jwt,
                                      @PathVariable Long id,
                                      @Valid @RequestBody QuickDetailRequest request) {
        return service.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
