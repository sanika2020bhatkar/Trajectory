package com.trajectory.details;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuickDetailRepository extends JpaRepository<QuickDetail, Long> {

    List<QuickDetail> findAllByUserIdOrderByPositionAscIdAsc(Long userId);

    Optional<QuickDetail> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
