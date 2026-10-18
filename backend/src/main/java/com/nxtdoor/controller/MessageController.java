package com.nxtdoor.controller;

import com.nxtdoor.dto.MessageRequest;
import com.nxtdoor.dto.MessageResponse;
import com.nxtdoor.service.MessageService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matches/{matchId}/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    /** The full conversation, oldest first. The chat screen polls this every 3 seconds. */
    @GetMapping
    public List<MessageResponse> conversation(Authentication authentication, @PathVariable UUID matchId) {
        return messageService.conversation(authentication.getName(), matchId);
    }

    @PostMapping
    public ResponseEntity<MessageResponse> send(Authentication authentication, @PathVariable UUID matchId,
                                                @Valid @RequestBody MessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(messageService.send(authentication.getName(), matchId, request.body()));
    }
}
