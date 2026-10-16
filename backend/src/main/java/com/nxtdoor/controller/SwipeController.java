package com.nxtdoor.controller;

import com.nxtdoor.dto.MatchResponse;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.dto.SwipeRequest;
import com.nxtdoor.dto.SwipeResponse;
import com.nxtdoor.service.SwipeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class SwipeController {

    private final SwipeService swipeService;

    public SwipeController(SwipeService swipeService) {
        this.swipeService = swipeService;
    }

    /** 200 with the next profile to swipe on, or 204 when there's nobody left. */
    @GetMapping("/discover")
    public ResponseEntity<ProfileResponse> discover(Authentication authentication) {
        return swipeService.nextCandidate(authentication.getName())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/swipes")
    public ResponseEntity<SwipeResponse> swipe(Authentication authentication,
                                               @Valid @RequestBody SwipeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(swipeService.swipe(authentication.getName(), request));
    }

    @GetMapping("/matches")
    public List<MatchResponse> matches(Authentication authentication) {
        return swipeService.matches(authentication.getName());
    }
}
