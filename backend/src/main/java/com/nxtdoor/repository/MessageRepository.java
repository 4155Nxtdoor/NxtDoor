package com.nxtdoor.repository;

import com.nxtdoor.model.Message;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, UUID> {
    List<Message> findByMatchIdOrderByCreatedAtAsc(UUID matchId);
}
