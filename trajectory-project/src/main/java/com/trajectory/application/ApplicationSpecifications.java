package com.trajectory.application;

import org.springframework.data.jpa.domain.Specification;

import java.util.Collection;
import java.util.Locale;

final class ApplicationSpecifications {

    private ApplicationSpecifications() {
    }

    static Specification<JobApplication> belongsTo(Long userId) {
        return (root, query, cb) -> cb.equal(root.get("user").get("id"), userId);
    }

    static Specification<JobApplication> matchesSearch(String term) {
        String pattern = "%" + escapeLike(term.toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.<String>get("companyName")), pattern, '\\'),
                cb.like(cb.lower(root.<String>get("jobTitle")), pattern, '\\')
        );
    }

    static Specification<JobApplication> hasStatusIn(Collection<ApplicationStatus> statuses) {
        return (root, query, cb) -> root.get("status").in(statuses);
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}