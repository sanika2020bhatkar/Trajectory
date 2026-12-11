package com.trajectory.file;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * The file's bytes, kept apart from {@link StoredFile} so they are only read when someone
 * actually opens or downloads the file. Shares the same ID as its StoredFile.
 */
@Entity
@Table(name = "stored_file_data")
public class StoredFileData {

    @Id
    private Long fileId;

    @Column(columnDefinition = "MEDIUMBLOB")
    private byte[] data;

    protected StoredFileData() {
        // Required by JPA
    }

    public StoredFileData(Long fileId, byte[] data) {
        this.fileId = fileId;
        this.data = data;
    }

    public Long getFileId() {
        return fileId;
    }

    public byte[] getData() {
        return data;
    }
}
