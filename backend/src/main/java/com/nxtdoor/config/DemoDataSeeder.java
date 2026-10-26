package com.nxtdoor.config;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fills the database with demo accounts for manual testing and the class demo. Runs only when the
 * {@code seed} profile is active, e.g. {@code mvn spring-boot:run -Dspring-boot.run.profiles=seed}.
 *
 * <p>Every run first deletes the previous demo accounts (and, through cascades, their profiles,
 * swipes, matches and messages), so re-running resets the demo. Accounts that aren't demo
 * accounts are never touched.
 */
@Component
@Profile("seed")
public class DemoDataSeeder implements ApplicationRunner {

    public static final String PASSWORD = "nxtdoor-demo";
    /** Demo accounts are {@code demo.<name>@charlotte.edu}, so they can't collide with real students. */
    public static final String EMAIL_PATTERN = "demo.%@charlotte.edu";

    private static final Logger logger = LoggerFactory.getLogger(DemoDataSeeder.class);

    private record Person(String name, String bio, List<String> interests) {
    }

    private static final List<Person> PEOPLE = List.of(
            new Person("Jane", "CS junior who codes by day and bakes by night. Always down for a study session at Atkins.",
                    List.of("Tech", "Cooking", "Music")),
            new Person("Maria", "Nursing student, trail runner, and a big fan of trying every taco place in Charlotte.",
                    List.of("Running", "Hiking", "Cooking")),
            new Person("Alex", "Film minor with too many opinions about movies. Looking for people to hit the Union movie nights with.",
                    List.of("Movies", "Photography", "Gaming")),
            new Person("Sam", "Transfer student, new to Charlotte. Want to find people to explore the city with.",
                    List.of("Travel", "Hiking", "Photography")),
            new Person("Taylor", "Music education major. I play guitar and I'm always looking for people to jam with.",
                    List.of("Music", "Art", "Movies")),
            new Person("Chris", "Engineering student and weekend rock climber. Ask me about the climbing wall at the rec center.",
                    List.of("Hiking", "Tech", "Running")),
            new Person("Jordan", "Business major who loves board game nights and finding the best coffee near campus.",
                    List.of("Gaming", "Cooking", "Travel")),
            new Person("Riley", "Art student. I sketch everywhere, so you'll probably find me in the Rowe building.",
                    List.of("Art", "Photography", "Music")),
            new Person("Casey", "Psych major and amateur chef. Let's swap recipes!",
                    List.of("Cooking", "Movies", "Art")),
            new Person("Devon", "Data science grad student. Runner, gamer, and occasional karaoke legend.",
                    List.of("Running", "Gaming", "Tech")),
            new Person("Morgan", "History buff and a big traveler. Planning a spring break trip and need ideas.",
                    List.of("Travel", "Photography", "Movies")),
            new Person("Avery", "Biology major who spends weekends hiking Crowders Mountain.",
                    List.of("Hiking", "Running", "Photography")),
            new Person("Jamie", "Game design student. Always building something, always down for a co-op game.",
                    List.of("Gaming", "Tech", "Art")),
            new Person("Skyler", "Marketing student, plant parent, and live music regular.",
                    List.of("Music", "Travel", "Cooking")),
            new Person("Parker", "Math major who runs the campus chess club. All skill levels welcome!",
                    List.of("Tech", "Movies", "Gaming")));

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
    }

    /** Runs in one transaction, so a failed seed leaves the database as it was. */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed();
    }

    /** Callers must run this inside a transaction (as {@link #run} does). */
    public void seed() {
        int removed = jdbc.update("DELETE FROM users WHERE email LIKE ?", EMAIL_PATTERN);

        Instant now = Instant.now();
        String passwordHash = passwordEncoder.encode(PASSWORD);
        Map<String, UUID> ids = new HashMap<>();
        for (Person person : PEOPLE) {
            ids.put(person.name(), createAccount(person, passwordHash, now));
        }

        // Jane is the presenter account: two matches with history to show off chat...
        match(ids, "Jane", "Maria", now.minus(Duration.ofDays(3)), List.of(
                "Maria|Hey Jane! I saw you're into cooking too. What's your go-to dish?",
                "Jane|Hi! Probably homemade pasta. Yours?",
                "Maria|Tacos, always. Have you been to the place on North Tryon?",
                "Jane|Not yet! Want to check it out after class on Thursday?"));
        match(ids, "Jane", "Alex", now.minus(Duration.ofDays(1)), List.of(
                "Alex|Okay, important question: favorite movie of all time?",
                "Jane|That's impossible to answer. Top three?",
                "Alex|Fair. There's a movie night at the Union this Friday if you're free!"));
        // ...and three people who already liked her, so swiping yes on them in the demo
        // triggers "It's a Match!" immediately.
        for (String admirer : List.of("Chris", "Jordan", "Riley")) {
            swipe(ids, admirer, "Jane", true, now.minus(Duration.ofHours(6)));
        }

        // A match between two other people, plus some one-sided swipes for realism.
        match(ids, "Sam", "Taylor", now.minus(Duration.ofDays(2)), List.of(
                "Sam|Hey! Any recommendations for live music around Charlotte?",
                "Taylor|The Evening Muse in NoDa is great. I can show you around sometime!"));
        swipe(ids, "Casey", "Devon", true, now.minus(Duration.ofDays(1)));
        swipe(ids, "Morgan", "Avery", false, now.minus(Duration.ofDays(1)));
        swipe(ids, "Parker", "Jamie", true, now.minus(Duration.ofHours(12)));

        logger.info("Seeded {} demo accounts (removed {} old ones). Log in as demo.<name>@charlotte.edu "
                + "with password '{}', e.g. demo.jane@charlotte.edu.", PEOPLE.size(), removed, PASSWORD);
    }

    public static String emailFor(String name) {
        return "demo." + name.toLowerCase() + "@charlotte.edu";
    }

    private UUID createAccount(Person person, String passwordHash, Instant now) {
        UUID userId = UUID.randomUUID();
        UUID profileId = UUID.randomUUID();
        jdbc.update("INSERT INTO users (id, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, TRUE, ?)",
                userId, emailFor(person.name()), passwordHash, Timestamp.from(now.minus(Duration.ofDays(7))));
        jdbc.update("INSERT INTO profiles (id, user_id, name, bio) VALUES (?, ?, ?, ?)",
                profileId, userId, person.name(), person.bio());
        for (String interest : person.interests()) {
            jdbc.update("INSERT INTO profile_interests (profile_id, interest) VALUES (?, ?)", profileId, interest);
        }
        for (int order = 0; order < 3; order++) {
            String url = "https://picsum.photos/seed/nxtdoor-" + person.name().toLowerCase() + "-" + order + "/600/800";
            jdbc.update("INSERT INTO profile_photos (profile_id, photo_url, photo_order) VALUES (?, ?, ?)",
                    profileId, url, order);
        }
        return userId;
    }

    private void swipe(Map<String, UUID> ids, String from, String to, boolean liked, Instant at) {
        jdbc.update("INSERT INTO swipes (id, swiper_id, target_id, liked, created_at) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), ids.get(from), ids.get(to), liked, Timestamp.from(at));
    }

    /**
     * A mutual "yes" (both swipes plus the match row, as the app would create them) followed by a
     * conversation. Each message is {@code "Sender|text"}, sent a few minutes apart after the match.
     */
    private void match(Map<String, UUID> ids, String a, String b, Instant matchedAt, List<String> conversation) {
        swipe(ids, a, b, true, matchedAt.minus(Duration.ofHours(1)));
        swipe(ids, b, a, true, matchedAt);
        UUID matchId = UUID.randomUUID();
        jdbc.update("INSERT INTO matches (id, user_one_id, user_two_id, created_at) "
                        + "VALUES (?, LEAST(?::uuid, ?::uuid), GREATEST(?::uuid, ?::uuid), ?)",
                matchId, ids.get(a), ids.get(b), ids.get(a), ids.get(b), Timestamp.from(matchedAt));

        Instant sentAt = matchedAt;
        for (String line : conversation) {
            String[] parts = line.split("\\|", 2);
            sentAt = sentAt.plus(Duration.ofMinutes(7));
            jdbc.update("INSERT INTO messages (id, match_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
                    UUID.randomUUID(), matchId, ids.get(parts[0]), parts[1], Timestamp.from(sentAt));
        }
    }
}
