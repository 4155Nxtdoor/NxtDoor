package com.nxtdoor.service;

import jakarta.mail.MessagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class VerificationEmailService {

    private static final Logger logger = LoggerFactory.getLogger(VerificationEmailService.class);
    private static final String SUBJECT = "Verify your NxtDoor account";

    private final JavaMailSender mailSender;
    private final String mailPassword;
    private final String from;
    private final String frontendOrigin;

    public VerificationEmailService(JavaMailSender mailSender,
                                    @Value("${spring.mail.password:}") String mailPassword,
                                    @Value("${nxtdoor.email.from:NxtDoor <nxtdoor.onboarding@gmail.com>}") String from,
                                    @Value("${nxtdoor.cors.allowed-origin}") String frontendOrigin) {
        this.mailSender = mailSender;
        this.mailPassword = mailPassword;
        this.from = from;
        this.frontendOrigin = frontendOrigin;
    }

    /**
     * Sends the verification link through Gmail SMTP. Delivery failures are logged with the link
     * rather than thrown, so a rejected send never blocks registration during a demo.
     */
    public void sendVerification(String email, String token) {
        String link = frontendOrigin + "/verify?token=" + token;
        if (mailPassword.isBlank()) {
            logger.info("MAIL_PASSWORD is not set. Verification link for {}: {}", email, link);
            return;
        }
        try {
            var message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(email);
            helper.setSubject(SUBJECT);
            helper.setText(text(link), html(link));
            mailSender.send(message);
            logger.info("Verification email sent to {}", email);
        } catch (MailException | MessagingException exception) {
            logger.warn("Could not send the verification email to {} ({}). Verification link: {}",
                    email, exception.getMessage(), link);
        }
    }

    private String text(String link) {
        return """
                Welcome to NxtDoor!

                Confirm your @charlotte.edu email address to finish creating your account:
                %s

                This link expires in 24 hours. If you didn't sign up for NxtDoor, you can ignore this email.
                """.formatted(link);
    }

    private String html(String link) {
        return """
                <p>Welcome to NxtDoor!</p>
                <p>Confirm your @charlotte.edu email address to finish creating your account:</p>
                <p><a href="%1$s">Verify my email</a></p>
                <p>This link expires in 24 hours. If you didn't sign up for NxtDoor, you can ignore this email.</p>
                """.formatted(link);
    }
}
