package com.nxtdoor.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.nxtdoor.config.DemoDataSeeder;
import com.nxtdoor.model.Profile;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.ProfileRepository;
import com.nxtdoor.repository.UserRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

@AutoConfigureMockMvc
class DemoDataSeederTest extends NxtDoorIntegrationTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private TransactionTemplate transactions;
    @Autowired
    private UserRepository users;
    @Autowired
    private ProfileRepository profiles;

    private DemoDataSeeder seeder;

    @BeforeEach
    void createSeeder() {
        // The seeder bean only exists under the "seed" profile, so build it directly.
        seeder = new DemoDataSeeder(jdbc, passwordEncoder);
    }

    @Test
    void seededAccountsCanLogInAndHaveCompleteProfiles() throws Exception {
        seed();
        String jane = login("Jane");

        mvc.perform(get("/api/profile").header("Authorization", jane))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Jane"))
                .andExpect(jsonPath("$.interests.length()").value(3))
                .andExpect(jsonPath("$.photoUrls.length()").value(3));
        assertThat(count("SELECT count(*) FROM users WHERE email LIKE 'demo.%@charlotte.edu'")).isEqualTo(15);
    }

    @Test
    void janeStartsWithTwoMatchesAndTheirConversations() throws Exception {
        seed();
        String jane = login("Jane");

        String matches = mvc.perform(get("/api/matches").header("Authorization", jane))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].profile.name").value("Alex"))
                .andExpect(jsonPath("$[1].profile.name").value("Maria"))
                .andReturn().getResponse().getContentAsString();

        String mariaMatch = JsonPath.read(matches, "$[1].matchId");
        mvc.perform(get("/api/matches/" + mariaMatch + "/messages").header("Authorization", jane))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].mine").value(false))
                .andExpect(jsonPath("$[1].mine").value(true))
                .andExpect(jsonPath("$[3].body").value("Not yet! Want to check it out after class on Thursday?"));

        assertThat(count("SELECT count(*) FROM messages m JOIN matches x ON x.id = m.match_id "
                + "WHERE m.created_at <= x.created_at")).as("messages come after their match").isZero();
    }

    @Test
    void swipingYesOnAnAdmirerMatchesImmediately() throws Exception {
        seed();
        String jane = login("Jane");

        mvc.perform(post("/api/swipes").header("Authorization", jane).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetUserId\":\"" + userId("Chris") + "\",\"liked\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.matched").value(true))
                .andExpect(jsonPath("$.match.profile.name").value("Chris"));
    }

    @Test
    void janesDeckHoldsEveryoneSheHasNotSwipedOn() throws Exception {
        seed();
        String jane = login("Jane");

        Set<String> deck = new HashSet<>();
        String body;
        while (!(body = mvc.perform(get("/api/discover").header("Authorization", jane))
                .andReturn().getResponse().getContentAsString()).isEmpty()) {
            String name = JsonPath.read(body, "$.name");
            assertThat(deck.add(name)).isTrue();
            mvc.perform(post("/api/swipes").header("Authorization", jane).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"targetUserId\":\"" + JsonPath.read(body, "$.userId") + "\",\"liked\":false}"));
        }

        assertThat(deck).hasSize(12).doesNotContain("Jane", "Maria", "Alex");
    }

    @Test
    void reseedingResetsDemoDataWithoutTouchingRealUsers() throws Exception {
        User real = new User("realstudent@charlotte.edu", "unused-hash");
        real.verifyEmail();
        real = users.save(real);
        Profile realProfile = new Profile(real.getId(), "Real Student", null, List.of());
        realProfile.addPhoto("https://img/real.jpg");
        profiles.save(realProfile);

        seed();
        String jane = login("Jane");
        mvc.perform(post("/api/swipes").header("Authorization", jane).contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetUserId\":\"" + userId("Chris") + "\",\"liked\":true}"));
        assertThat(count("SELECT count(*) FROM matches")).isEqualTo(4);

        seed();

        assertThat(count("SELECT count(*) FROM users WHERE email LIKE 'demo.%@charlotte.edu'")).isEqualTo(15);
        assertThat(count("SELECT count(*) FROM matches")).as("Jane's demo match was reset").isEqualTo(3);
        assertThat(users.findByEmail("realstudent@charlotte.edu")).isPresent();
        assertThat(profiles.findByUserId(real.getId())).get()
                .satisfies(profile -> assertThat(profile.getPhotoUrls()).containsExactly("https://img/real.jpg"));
        assertThat(count("SELECT count(*) FROM swipes WHERE swiper_id = '" + real.getId()
                + "' OR target_id = '" + real.getId() + "'")).isZero();
    }

    private void seed() {
        transactions.executeWithoutResult(tx -> seeder.seed());
    }

    private String login(String name) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + DemoDataSeeder.emailFor(name) + "\",\"password\":\""
                                + DemoDataSeeder.PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.token");
    }

    private String userId(String name) {
        return users.findByEmail(DemoDataSeeder.emailFor(name)).orElseThrow().getId().toString();
    }

    private long count(String sql) {
        return jdbc.queryForObject(sql, Long.class);
    }
}
