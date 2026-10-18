package com.nxtdoor.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * A mutual "yes" between two users. Rows are only created through
 * {@code MatchRepository.createIfAbsent}, which stores the pair in the order the database requires.
 */
@Entity
@Table(name = "matches")
public class Match {

    @Id
    private UUID id;

    @Column(name = "user_one_id", nullable = false)
    private UUID userOneId;

    @Column(name = "user_two_id", nullable = false)
    private UUID userTwoId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Match() {
    }

    public UUID getId() { return id; }
    public Instant getCreatedAt() { return createdAt; }


    public boolean involves(UUID userId) {
        return userOneId.equals(userId) || userTwoId.equals(userId);
    }

    /** The user in this match who isn't {@code userId}. */
    public UUID otherUser(UUID userId) {
        return userOneId.equals(userId) ? userTwoId : userOneId;
    }
}
