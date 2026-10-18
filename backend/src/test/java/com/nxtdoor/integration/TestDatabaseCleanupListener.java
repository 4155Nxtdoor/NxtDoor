package com.nxtdoor.integration;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestContext;
import org.springframework.test.context.support.AbstractTestExecutionListener;

public class TestDatabaseCleanupListener extends AbstractTestExecutionListener {

    @Override
    public void afterTestMethod(TestContext testContext) {
        JdbcTemplate jdbcTemplate = testContext.getApplicationContext().getBean(JdbcTemplate.class);
        jdbcTemplate.execute("TRUNCATE TABLE messages, matches, swipes, profile_photos, profile_interests, profiles, verification_tokens, users CASCADE");
    }
}