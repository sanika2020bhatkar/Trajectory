package com.trajectory.autofill;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** POST /api/autofill (api-design 10.1). Returns suggestions only; nothing is saved. */
@RestController
@RequestMapping("/api/autofill")
public class AutofillController {

    private final AutofillService autofillService;

    public AutofillController(AutofillService autofillService) {
        this.autofillService = autofillService;
    }

    @PostMapping
    public AutofillResponse fill(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AutofillRequest request) {
        return autofillService.fill(Long.valueOf(jwt.getSubject()), request);
    }
}
