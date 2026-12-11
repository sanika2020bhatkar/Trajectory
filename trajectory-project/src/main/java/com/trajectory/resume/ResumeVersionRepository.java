package com.trajectory.resume;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResumeVersionRepository extends JpaRepository<ResumeVersion, Long> {

    Optional<ResumeVersion> findByIdAndResumeId(Long id, Long resumeId);

    /** A version, but only if its resume belongs to this user (BR-12). */
    Optional<ResumeVersion> findByIdAndResumeUserId(Long id, Long userId);

    long countByResumeId(Long resumeId);

    /** For each version this user has linked to applications: how many applications use it. */
    @Query("""
            SELECT new com.trajectory.resume.VersionUsage(a.resumeVersion.id, COUNT(a))
            FROM JobApplication a
            WHERE a.user.id = :userId AND a.resumeVersion IS NOT NULL
            GROUP BY a.resumeVersion.id
            """)
    List<VersionUsage> countUsageByUser(@Param("userId") Long userId);
}
