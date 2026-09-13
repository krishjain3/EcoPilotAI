package com.ecopilot.repository;

import com.ecopilot.entity.OptimizationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OptimizationRecordRepository extends JpaRepository<OptimizationRecord, Long> {
    Optional<OptimizationRecord> findTopByOrderByTimestampDesc();
}
