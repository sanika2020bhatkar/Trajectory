package com.trajectory.application;

import com.trajectory.common.dto.PageResponse;
import com.trajectory.history.HistoryEntry;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class JobApplicationController {

    private final JobApplicationService applicationService;

    public JobApplicationController(JobApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping
    public ResponseEntity<ApplicationDetail> create(@AuthenticationPrincipal Jwt jwt,
                                                    @Valid @RequestBody CreateApplicationRequest request,
                                                    @RequestParam(defaultValue = "false") boolean allowDuplicate) {
        ApplicationDetail created = applicationService.create(userId(jwt), request, allowDuplicate);
        return ResponseEntity.created(URI.create("/api/applications/" + created.id())).body(created);
    }

    @GetMapping
    public PageResponse<ApplicationSummary> list(@AuthenticationPrincipal Jwt jwt,
                                                 @RequestParam(required = false) String search,
                                                 @RequestParam(name = "status", required = false) List<ApplicationStatus> statuses,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "10") int size,
                                                 @RequestParam(defaultValue = "updatedAt,desc") String sort) {
        return applicationService.list(userId(jwt), search, statuses, page, size, sort);
    }

    @GetMapping("/locations")
    public List<String> recentLocations(@AuthenticationPrincipal Jwt jwt) {
        return applicationService.recentLocations(userId(jwt));
    }

    @GetMapping("/{id}")
    public ApplicationDetail get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return applicationService.get(userId(jwt), id);
    }

    @PutMapping("/{id}")
    public ApplicationDetail update(@AuthenticationPrincipal Jwt jwt,
                                    @PathVariable Long id,
                                    @Valid @RequestBody UpdateApplicationRequest request) {
        return applicationService.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        applicationService.delete(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ApplicationDetail changeStatus(@AuthenticationPrincipal Jwt jwt,
                                          @PathVariable Long id,
                                          @Valid @RequestBody ChangeStatusRequest request) {
        return applicationService.changeStatus(userId(jwt), id, request);
    }

    @PatchMapping("/{id}/follow-up")
    public ApplicationDetail setFollowUp(@AuthenticationPrincipal Jwt jwt,
                                         @PathVariable Long id,
                                         @RequestBody FollowUpRequest request) {
        return applicationService.setFollowUp(userId(jwt), id, request);
    }

    @GetMapping("/{id}/history")
    public List<HistoryEntry> getHistory(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return applicationService.getHistory(userId(jwt), id);
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}