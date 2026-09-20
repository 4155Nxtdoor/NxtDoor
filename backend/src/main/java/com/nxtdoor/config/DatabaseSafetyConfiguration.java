package com.nxtdoor.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

@Configuration
public class DatabaseSafetyConfiguration {

    private final Environment environment;
    private final String productionDatabaseUrl;
    private final String testDatabaseUrl;
    private final String configuredDatabaseUrl;

    public DatabaseSafetyConfiguration(
            Environment environment,
            @Value("${DATABASE_URL:}") String productionDatabaseUrl,
            @Value("${TEST_DATABASE_URL:}") String testDatabaseUrl,
            @Value("${spring.datasource.url:}") String configuredDatabaseUrl) {
        this.environment = environment;
        this.productionDatabaseUrl = productionDatabaseUrl;
        this.testDatabaseUrl = testDatabaseUrl;
        this.configuredDatabaseUrl = configuredDatabaseUrl;
    }

    @PostConstruct
    void validateDatabaseSeparation() {
        if (productionDatabaseUrl.isBlank() || testDatabaseUrl.isBlank()) {
            throw new IllegalStateException("DATABASE_URL and TEST_DATABASE_URL must both be configured");
        }
        if (normalize(productionDatabaseUrl).equals(normalize(testDatabaseUrl))) {
            throw new IllegalStateException("Production and test databases must never be equal");
        }
        if (isTestProfileActive()
            && !normalize(testDatabaseUrl).equals(normalize(configuredDatabaseUrl))) {
            throw new IllegalStateException("Tests must use TEST_DATABASE_URL exclusively");
        }
    }

    private boolean isTestProfileActive() {
        for (String profile : environment.getActiveProfiles()) {
            if (profile.equals("test")) {
                return true;
            }
        }
        return false;
    }

    private String normalize(String url) {
        return url.trim().replaceFirst("^jdbc:", "").toLowerCase();
    }
}