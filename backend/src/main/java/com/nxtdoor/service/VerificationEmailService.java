package com.nxtdoor.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class VerificationEmailService {

    private static final Logger logger = LoggerFactory.getLogger(VerificationEmailService.class);
    private final String environment;

    public VerificationEmailService(@Value("${nxtdoor.environment:debug}") String environment) {
        this.environment = environment;
    }

    public void sendVerification(String email, String token) {
        logger.info("Verification email queued for {} in {} environment. Token: {}", email, environment, token);
    }
}