package com.nxtdoor.service;

import com.nxtdoor.dto.AuthResponse;
import com.nxtdoor.dto.LoginRequest;
import com.nxtdoor.dto.RegisterRequest;
import com.nxtdoor.model.User;
import com.nxtdoor.model.VerificationToken;
import com.nxtdoor.repository.UserRepository;
import com.nxtdoor.repository.VerificationTokenRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private static final String SCHOOL_DOMAIN = "@charlotte.edu";
    private final UserRepository users;
    private final VerificationTokenRepository tokens;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final VerificationEmailService emailService;

    public AuthService(UserRepository users, VerificationTokenRepository tokens,
                       PasswordEncoder passwordEncoder, JwtService jwtService,
                       VerificationEmailService emailService) {
        this.users = users;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
    }

    @Transactional
    public void register(RegisterRequest request) {
        String email = requireSchoolEmail(request.email());
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this email");
        }

        User user = users.save(new User(email, passwordEncoder.encode(request.password())));
        sendNewVerificationToken(user);
    }

    /**
     * Issues a fresh verification link so an expired or lost email doesn't lock the account out.
     * Responds the same way whether or not the account exists, so it can't be used to probe emails.
     */
    @Transactional
    public void resendVerification(String rawEmail) {
        users.findByEmail(normalize(rawEmail))
                .filter(user -> !user.isEmailVerified())
                .ifPresent(this::sendNewVerificationToken);
    }

    @Transactional
    public void verify(String token) {
        VerificationToken verificationToken = tokens.findByToken(token)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid verification token"));
        if (verificationToken.isExpired()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification token has expired");
        }
        User user = users.findById(verificationToken.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found"));
        user.verifyEmail();
        users.save(user);
        tokens.delete(verificationToken);
    }

    public AuthResponse login(LoginRequest request) {
        String email = requireSchoolEmail(request.email());
        User user = users.findByEmail(email)
                .filter(found -> passwordEncoder.matches(request.password(), found.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Incorrect email or password"));
        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Please verify your email before logging in");
        }
        return new AuthResponse(jwtService.issue(user.getEmail()), user.getEmail());
    }

    private void sendNewVerificationToken(User user) {
        String token = UUID.randomUUID().toString().replace("-", "");
        tokens.deleteByUserId(user.getId());
        tokens.save(new VerificationToken(token, user.getId(), Instant.now().plus(Duration.ofHours(24))));
        emailService.sendVerification(user.getEmail(), token);
    }

    private String requireSchoolEmail(String rawEmail) {
        String email = normalize(rawEmail);
        if (!email.endsWith(SCHOOL_DOMAIN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A @charlotte.edu email is required");
        }
        return email;
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}