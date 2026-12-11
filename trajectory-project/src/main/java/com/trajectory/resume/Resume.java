package com.trajectory.resume;

import com.trajectory.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** A named resume, such as "Tech Resume". Each upload of it is a {@link ResumeVersion}. */
@Entity
@Table(name = "resumes")
public class Resume {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    private String name;

    /** The highest version number ever given out. Only goes up, so numbers are never reused (BR-13). */
    private int lastVersionNumber;

    @OneToMany(mappedBy = "resume")
    @OrderBy("versionNumber DESC")
    private List<ResumeVersion> versions = new ArrayList<>();

    @Generated(event = EventType.INSERT)
    @Column(updatable = false)
    private Instant createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    private Instant updatedAt;

    protected Resume() {
        // Required by JPA
    }

    public Resume(User user, String name) {
        this.user = user;
        this.name = name;
    }

    /** Hands out the next version number: 1, 2, 3 ... */
    public int nextVersionNumber() {
        lastVersionNumber++;
        return lastVersionNumber;
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getLastVersionNumber() {
        return lastVersionNumber;
    }

    /** Newest first. */
    public List<ResumeVersion> getVersions() {
        return versions;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
