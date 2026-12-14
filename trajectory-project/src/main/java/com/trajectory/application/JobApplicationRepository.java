package com.trajectory.application;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long>,
        JpaSpecificationExecutor<JobApplication> {

    Optional<JobApplication> findByIdAndUserId(Long id, Long userId);

    @Query("""
            SELECT COUNT(a) > 0 FROM JobApplication a
            WHERE a.user.id = :userId
              AND LOWER(a.companyName) = LOWER(:companyName)
              AND LOWER(a.jobTitle) = LOWER(:jobTitle)
              AND a.status IN :statuses
            """)
    boolean existsDuplicate(@Param("userId") Long userId,
                            @Param("companyName") String companyName,
                            @Param("jobTitle") String jobTitle,
                            @Param("statuses") Collection<ApplicationStatus> statuses);

    @Query("""
            SELECT new com.trajectory.application.StatusCount(a.status, COUNT(a))
            FROM JobApplication a
            WHERE a.user.id = :userId
            GROUP BY a.status
            """)
    List<StatusCount> countByStatus(@Param("userId") Long userId);

    List<JobApplication> findTop5ByUserIdOrderByUpdatedAtDescIdDesc(Long userId);

    /** The user's locations, most recently updated application first (FR-APP-12). Duplicates are removed in the service. */
    @Query("""
            SELECT a.location FROM JobApplication a
            WHERE a.user.id = :userId AND a.location IS NOT NULL
            ORDER BY a.updatedAt DESC, a.id DESC
            """)
    List<String> findRecentLocations(@Param("userId") Long userId, Pageable pageable);

    /** Active applications whose follow-up date is today or earlier, oldest date first (FR-DSH-07, BR-22). */
    @Query("""
            SELECT a FROM JobApplication a
            WHERE a.user.id = :userId
              AND a.followUpDate <= :today
              AND a.status IN :statuses
            ORDER BY a.followUpDate ASC, a.id ASC
            """)
    List<JobApplication> findFollowUpsDue(@Param("userId") Long userId,
                                          @Param("today") LocalDate today,
                                          @Param("statuses") Collection<ApplicationStatus> statuses,
                                          Pageable pageable);

    @Query("""
            SELECT COUNT(a) FROM JobApplication a
            WHERE a.user.id = :userId
              AND a.followUpDate <= :today
              AND a.status IN :statuses
            """)
    long countFollowUpsDue(@Param("userId") Long userId,
                           @Param("today") LocalDate today,
                           @Param("statuses") Collection<ApplicationStatus> statuses);
}
