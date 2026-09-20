package com.nxtdoor.repository;

import com.nxtdoor.model.VerificationToken;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VerificationTokenRepository extends JpaRepository<VerificationToken, java.util.UUID> {
    Optional<VerificationToken> findByToken(String token);
    void deleteByUserId(java.util.UUID userId);
}