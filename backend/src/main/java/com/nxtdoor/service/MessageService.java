package com.nxtdoor.service;

import com.nxtdoor.dto.MessageResponse;
import com.nxtdoor.model.Match;
import com.nxtdoor.model.Message;
import com.nxtdoor.repository.MatchRepository;
import com.nxtdoor.repository.MessageRepository;
import com.nxtdoor.repository.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MessageService {

    private final UserRepository users;
    private final MatchRepository matches;
    private final MessageRepository messages;

    public MessageService(UserRepository users, MatchRepository matches, MessageRepository messages) {
        this.users = users;
        this.matches = matches;
        this.messages = messages;
    }

    /** The whole conversation for a match, oldest first. */
    @Transactional(readOnly = true)
    public List<MessageResponse> conversation(String email, UUID matchId) {
        UUID me = userIdFor(email);
        Match match = matchFor(me, matchId);
        return messages.findByMatchIdOrderByCreatedAtAsc(match.getId()).stream()
                .map(message -> MessageResponse.from(message, me))
                .toList();
    }

    @Transactional
    public MessageResponse send(String email, UUID matchId, String body) {
        UUID me = userIdFor(email);
        Match match = matchFor(me, matchId);
        Message message = messages.save(new Message(match.getId(), me, body.strip()));
        return MessageResponse.from(message, me);
    }

    /**
     * Only the two matched users can see a match. Everyone else gets the same 404 as for a match
     * that doesn't exist, so the API never reveals which matches exist.
     */
    private Match matchFor(UUID userId, UUID matchId) {
        return matches.findById(matchId)
                .filter(match -> match.involves(userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match not found"));
    }

    private UUID userIdFor(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"))
                .getId();
    }
}
