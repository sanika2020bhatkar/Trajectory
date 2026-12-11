package com.trajectory.resume;

import com.trajectory.file.StoredFile;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Generated;

import java.time.Instant;

/** One upload of a resume: "Tech Resume v3". Points to exactly one PDF. */
@Entity
@Table(name = "resume_versions")
public class ResumeVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resume_id")
    private Resume resume;

    private int versionNumber;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "file_id")
    private StoredFile file;

    @Generated
    @Column(updatable = false)
    private Instant createdAt;

    protected ResumeVersion() {
        // Required by JPA
    }

    public ResumeVersion(Resume resume, int versionNumber, StoredFile file) {
        this.resume = resume;
        this.versionNumber = versionNumber;
        this.file = file;
    }

    public Long getId() {
        return id;
    }

    public Resume getResume() {
        return resume;
    }

    public int getVersionNumber() {
        return versionNumber;
    }

    public StoredFile getFile() {
        return file;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
