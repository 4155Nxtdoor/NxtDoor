package com.nxtdoor.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nxtdoor.dto.RegisterRequest;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.UserRepository;
import com.nxtdoor.repository.VerificationTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository users;
    @Mock
    private VerificationTokenRepository tokens;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private VerificationEmailService emailService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(users, tokens, passwordEncoder, jwtService, emailService);
    }

    @Test
    void rejectsNonCharlotteEmail() {
        assertThrows(ResponseStatusException.class,
                () -> authService.register(new RegisterRequest("student@example.com", "password123")));
        verify(users, never()).save(any(User.class));
    }

    @Test
    void acceptsCharlotteEmailAndHashesPassword() {
        when(users.existsByEmail("student@charlotte.edu")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        authService.register(new RegisterRequest("Student@Charlotte.edu", "password123"));

        verify(passwordEncoder).encode("password123");
        verify(emailService).sendVerification(any(String.class), any(String.class));
    }
}