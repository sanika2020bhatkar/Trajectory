package com.trajectory.details;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CertificationRepository extends JpaRepository<Certification, Long> {

    /** Loads each certification's file details in the same query (not the file's bytes). */
    @EntityGraph(attributePaths = "file")
    List<Certification> findAllByUserId(Long userId);

    @EntityGraph(attributePaths = "file")
    Optional<Certification> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
