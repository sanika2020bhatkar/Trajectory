package com.trajectory.resume;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ResumeVersionRepository extends JpaRepository<ResumeVersion, Long> {

    Optional<ResumeVersion> findByIdAndResumeId(Long id, Long resumeId);

    long countByResumeId(Long resumeId);
}
