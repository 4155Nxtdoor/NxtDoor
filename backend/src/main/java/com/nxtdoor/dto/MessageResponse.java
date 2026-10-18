package com.nxtdoor.dto;

import com.nxtdoor.model.Message;
import java.time.Instant;
import java.util.UUID;

/** {@code mine} is true when the signed-in user sent the message, so the chat UI can align it. */
public record MessageResponse(UUID id, UUID matchId, UUID senderId, String body, Instant sentAt,
                              boolean mine) {
    public static MessageResponse from(Message message, UUID viewerId) {
        return new MessageResponse(message.getId(), message.getMatchId(), message.getSenderId(),
                message.getBody(), message.getCreatedAt(), message.getSenderId().equals(viewerId));
    }
}
