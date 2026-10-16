package com.nxtdoor.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "swipes")
public class Swipe {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "swiper_id", nullable = false)
    private UUID swiperId;

    @Column(name = "target_id", nullable = false)
    private UUID targetId;

    @Column(nullable = false)
    private boolean liked;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected Swipe() {
    }

    public Swipe(UUID swiperId, UUID targetId, boolean liked) {
        this.swiperId = swiperId;
        this.targetId = targetId;
        this.liked = liked;
    }

    public UUID getId() { return id; }
    public UUID getSwiperId() { return swiperId; }
    public UUID getTargetId() { return targetId; }
    public boolean isLiked() { return liked; }
    public Instant getCreatedAt() { return createdAt; }
}
