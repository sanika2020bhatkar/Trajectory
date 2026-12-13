package com.trajectory.autofill;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface AutofillUsageRepository extends JpaRepository<AutofillUsage, AutofillUsageId> {

    /**
     * Adds one to the user's count for the day, creating the row if needed. One statement, so two
     * requests at the same moment can't both read "9" and both go ahead (database-design 3.9).
     */
    @Modifying
    @Query(value = """
            INSERT INTO autofill_usage (user_id, usage_date, fill_count) VALUES (:userId, :day, 1)
            ON DUPLICATE KEY UPDATE fill_count = fill_count + 1""", nativeQuery = true)
    void addOne(@Param("userId") Long userId, @Param("day") LocalDate day);

    @Query(value = "SELECT fill_count FROM autofill_usage WHERE user_id = :userId AND usage_date = :day",
            nativeQuery = true)
    Optional<Integer> findCount(@Param("userId") Long userId, @Param("day") LocalDate day);
}
