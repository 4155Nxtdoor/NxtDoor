package com.nxtdoor.controller;

import com.nxtdoor.dto.AuthResponse;
import com.nxtdoor.dto.LoginRequest;
import com.nxtdoor.dto.RegisterRequest;
import com.nxtdoor.dto.ResendVerificationRequest;
import com.nxtdoor.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Check your email to verify your account"));
    }

    @PostMapping("/verify")
    public Map<String, String> verify(@RequestParam String token) {
        authService.verify(token);
        return Map.of("message", "Email verified");
    }

    @PostMapping("/resend-verification")
    public Map<String, String> resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        authService.resendVerification(request.email());
        return Map.of("message", "If that account still needs verifying, a new link has been sent");
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}