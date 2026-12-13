package com.trajectory.details;

import com.trajectory.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.time.Instant;

/** One label and value the user often types into job forms, e.g. "LinkedIn" and a link (FR-DET-02). */
@Entity
@Table(name = "quick_details")
public class QuickDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    private String label;

    /** "value" is a MySQL keyword, so the column is detail_value. */
    @Column(name = "detail_value")
    private String value;

    /** Order on the page, 0 first (BR-19). */
    private int position;

    @Generated(event = EventType.INSERT)
    @Column(updatable = false)
    private Instant createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    private Instant updatedAt;

    protected QuickDetail() {
        // Required by JPA
    }

    public QuickDetail(User user, String label, String value, int position) {
        this.user = user;
        this.label = label;
        this.value = value;
        this.position = position;
    }

    public Long getId() {
        return id;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public int getPosition() {
        return position;
    }

    public void setPosition(int position) {
        this.position = position;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
