package com.trajectory.file;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StoredFileDataRepository extends JpaRepository<StoredFileData, Long> {
}
