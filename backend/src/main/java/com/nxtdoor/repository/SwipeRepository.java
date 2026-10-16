package com.nxtdoor.repository;

import com.nxtdoor.model.Swipe;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SwipeRepository extends JpaRepository<Swipe, UUID> {
    boolean existsBySwiperIdAndTargetId(UUID swiperId, UUID targetId);
    boolean existsBySwiperIdAndTargetIdAndLikedTrue(UUID swiperId, UUID targetId);
}
