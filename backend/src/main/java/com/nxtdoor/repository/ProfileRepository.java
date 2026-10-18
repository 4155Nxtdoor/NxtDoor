package com.nxtdoor.repository;

import com.nxtdoor.model.Profile;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProfileRepository extends JpaRepository<Profile, UUID> {
    Optional<Profile> findByUserId(UUID userId);

    List<Profile> findByUserIdIn(Collection<UUID> userIds);

    /**
     * A random profile the user hasn't swiped on yet: verified accounts with at least one photo
     * (a complete profile), never their own.
     * Random order is the team's agreed candidate ordering for now.
     */
    @Query(value = """
            SELECT p.* FROM profiles p
            JOIN users u ON u.id = p.user_id
            WHERE u.email_verified
              AND p.user_id <> :userId
              AND EXISTS (SELECT 1 FROM profile_photos ph WHERE ph.profile_id = p.id)
              AND NOT EXISTS (
                  SELECT 1 FROM swipes s WHERE s.swiper_id = :userId AND s.target_id = p.user_id)
            ORDER BY random()
            LIMIT 1
            """, nativeQuery = true)
    Optional<Profile> findRandomCandidateFor(@Param("userId") UUID userId);
}
