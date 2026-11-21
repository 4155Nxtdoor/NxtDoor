package com.nxtdoor.repository;

import com.nxtdoor.model.Match;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Pair ordering is done in SQL with LEAST/GREATEST because Java's UUID
 * comparison
 * (signed longs) doesn't agree with PostgreSQL's (unsigned bytes).
 */
public interface MatchRepository extends JpaRepository<Match, UUID> {

        /**
         * Serializes Likes for the same unordered pair until the current transaction
         * ends.
         */
        @Query(value = """
                        SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(
                            'nxtdoor:swipe:' || CAST(LEAST(:a, :b) AS text) || ':' || CAST(GREATEST(:a, :b) AS text), 0
                        ))
                        """, nativeQuery = true)
        int lockPairForSwipe(@Param("a") UUID userA, @Param("b") UUID userB);

        /** Inserts the match unless the pair already has one. */
        @Modifying
        @Query(value = """
                        INSERT INTO matches (id, user_one_id, user_two_id, created_at)
                        VALUES (gen_random_uuid(), LEAST(:a, :b), GREATEST(:a, :b), now())
                        ON CONFLICT (user_one_id, user_two_id) DO NOTHING
                        """, nativeQuery = true)
        void createIfAbsent(@Param("a") UUID userA, @Param("b") UUID userB);

        @Query(value = """
                        SELECT * FROM matches
                        WHERE user_one_id = LEAST(:a, :b) AND user_two_id = GREATEST(:a, :b)
                        """, nativeQuery = true)
        Optional<Match> findByPair(@Param("a") UUID userA, @Param("b") UUID userB);

        @Query(value = """
                        SELECT * FROM matches
                        WHERE user_one_id = :userId OR user_two_id = :userId
                        ORDER BY created_at DESC
                        """, nativeQuery = true)
        List<Match> findAllForUser(@Param("userId") UUID userId);
}