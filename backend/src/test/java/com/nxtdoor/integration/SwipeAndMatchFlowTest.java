package com.nxtdoor.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.nxtdoor.model.Profile;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.MatchRepository;
import com.nxtdoor.repository.ProfileRepository;
import com.nxtdoor.repository.UserRepository;
import com.nxtdoor.service.JwtService;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

@AutoConfigureMockMvc
class SwipeAndMatchFlowTest extends NxtDoorIntegrationTest {

        @Autowired
        private MockMvc mvc;
        @Autowired
        private UserRepository users;
        @Autowired
        private ProfileRepository profiles;
        @Autowired
        private MatchRepository matches;
        @Autowired
        private JwtService jwtService;
        @Autowired
        private TransactionTemplate transactions;
        @Autowired
        private JdbcTemplate jdbc;

        /** A signed-in test account; {@code auth} is its Authorization header value. */
        private record Account(UUID id, String name, String auth) {
        }

        @Test
        void mutualYesCreatesOneMatchVisibleToBothUsers() throws Exception {
                Account alex = account("alex");
                Account blake = account("blake");

                swipe(alex, blake, true)
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.matched").value(false))
                                .andExpect(jsonPath("$.match").isEmpty());
                assertThat(matches.count()).isZero();

                swipe(blake, alex, true)
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.matched").value(true))
                                .andExpect(jsonPath("$.match.profile.userId").value(alex.id().toString()))
                                .andExpect(jsonPath("$.match.profile.name").value("alex"));
                assertThat(matches.count()).isEqualTo(1);

                mvc.perform(get("/api/matches").header("Authorization", alex.auth()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.length()").value(1))
                                .andExpect(jsonPath("$[0].profile.name").value("blake"));
                mvc.perform(get("/api/matches").header("Authorization", blake.auth()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.length()").value(1))
                                .andExpect(jsonPath("$[0].profile.name").value("alex"));
        }

        @Test
        void simultaneousMutualYesCreatesOneMatchVisibleToBothUsers() throws Exception {
                Account alex = account("alex");
                Account blake = account("blake");
                var secondPid = new CompletableFuture<Integer>();
                var executor = Executors.newSingleThreadExecutor();
                record Requests(MvcResult first, Future<MvcResult> second) {
                }

                try {
                        Requests requests = transactions.execute(tx -> {
                                try {
                                        Integer firstPid = jdbc.queryForObject("SELECT pg_backend_pid()",
                                                        Integer.class);
                                        MvcResult first = swipe(alex, blake, true)
                                                        .andExpect(status().isCreated()).andReturn();

                                        // Keep Alex's swipe uncommitted while Blake's request reaches the same pair.
                                        Future<MvcResult> second = executor
                                                        .submit(() -> transactions.execute(otherTx -> {
                                                                try {
                                                                        secondPid.complete(jdbc.queryForObject(
                                                                                        "SELECT pg_backend_pid()",
                                                                                        Integer.class));
                                                                        return swipe(blake, alex, true)
                                                                                        .andExpect(status().isCreated())
                                                                                        .andReturn();
                                                                } catch (Exception exception) {
                                                                        secondPid.completeExceptionally(exception);
                                                                        throw new IllegalStateException(
                                                                                        "The reciprocal swipe failed",
                                                                                        exception);
                                                                }
                                                        }));

                                        int pid = secondPid.get(10, TimeUnit.SECONDS);
                                        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
                                        while (!second.isDone()) {
                                                // Fixed code waits for Alex's pair lock; old code finishes with no
                                                // match.
                                                if (Boolean.TRUE.equals(jdbc.queryForObject(
                                                                "SELECT ? = ANY (pg_blocking_pids(?))", Boolean.class,
                                                                firstPid, pid))) {
                                                        break;
                                                }
                                                if (System.nanoTime() >= deadline) {
                                                        throw new AssertionError(
                                                                        "The reciprocal swipe neither finished nor waited for the first");
                                                }
                                                Thread.sleep(10);
                                        }
                                        return new Requests(first, second);
                                } catch (Exception exception) {
                                        throw new IllegalStateException("Could not coordinate simultaneous swipes",
                                                        exception);
                                }
                        });

                        MvcResult second = requests.second().get(10, TimeUnit.SECONDS);
                        boolean firstMatched = JsonPath.read(requests.first().getResponse().getContentAsString(),
                                        "$.matched");
                        boolean secondMatched = JsonPath.read(second.getResponse().getContentAsString(), "$.matched");
                        assertThat(List.of(firstMatched, secondMatched)).containsExactlyInAnyOrder(false, true);
                        assertThat(matches.count()).isEqualTo(1);

                        String matchId = matches.findByPair(alex.id(), blake.id()).orElseThrow().getId().toString();
                        mvc.perform(get("/api/matches").header("Authorization", alex.auth()))
                                        .andExpect(status().isOk())
                                        .andExpect(jsonPath("$.length()").value(1))
                                        .andExpect(jsonPath("$[0].matchId").value(matchId))
                                        .andExpect(jsonPath("$[0].profile.name").value("blake"));
                        mvc.perform(get("/api/matches").header("Authorization", blake.auth()))
                                        .andExpect(status().isOk())
                                        .andExpect(jsonPath("$.length()").value(1))
                                        .andExpect(jsonPath("$[0].matchId").value(matchId))
                                        .andExpect(jsonPath("$[0].profile.name").value("alex"));
                } finally {
                        executor.shutdownNow();
                        assertThat(executor.awaitTermination(10, TimeUnit.SECONDS))
                                        .as("the reciprocal swipe transaction finishes before database cleanup")
                                        .isTrue();
                }
        }

        @Test
        void aPairCanOnlyEverHaveOneMatch() {
                // Repeated inserts in either pair order must reuse the same match.
                Account alex = account("alex");
                Account blake = account("blake");

                transactions.executeWithoutResult(tx -> matches.createIfAbsent(alex.id(), blake.id()));
                transactions.executeWithoutResult(tx -> matches.createIfAbsent(blake.id(), alex.id()));
                transactions.executeWithoutResult(tx -> matches.createIfAbsent(alex.id(), blake.id()));

                assertThat(matches.count()).isEqualTo(1);
                assertThat(matches.findByPair(blake.id(), alex.id())).isPresent();
        }

        @Test
        void noMatchUnlessBothSayYes() throws Exception {
                Account alex = account("alex");
                Account blake = account("blake");
                Account casey = account("casey");

                swipe(alex, blake, true).andExpect(jsonPath("$.matched").value(false));
                swipe(blake, alex, false).andExpect(jsonPath("$.matched").value(false));

                swipe(alex, casey, false).andExpect(jsonPath("$.matched").value(false));
                swipe(casey, alex, true).andExpect(jsonPath("$.matched").value(false));

                assertThat(matches.count()).isZero();
                mvc.perform(get("/api/matches").header("Authorization", alex.auth()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.length()").value(0));
        }

        @Test
        void matchesAreListedNewestFirst() throws Exception {
                Account alex = account("alex");
                Account blake = account("blake");
                Account casey = account("casey");

                swipe(blake, alex, true);
                swipe(alex, blake, true);
                swipe(casey, alex, true);
                swipe(alex, casey, true);

                mvc.perform(get("/api/matches").header("Authorization", alex.auth()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.length()").value(2))
                                .andExpect(jsonPath("$[0].profile.name").value("casey"))
                                .andExpect(jsonPath("$[1].profile.name").value("blake"));
        }

        @Test
        void discoveryShowsEachOtherProfileOnceThenRunsOut() throws Exception {
                Account alex = account("alex");
                Set<UUID> others = Set.of(account("blake").id(), account("casey").id(), account("drew").id());
                unverifiedAccountWithProfile("unverified");
                users.save(verifiedUser("no-profile"));
                accountWithoutPhoto("no-photo");

                Set<UUID> seen = new HashSet<>();
                for (int i = 0; i < others.size(); i++) {
                        String body = mvc.perform(get("/api/discover").header("Authorization", alex.auth()))
                                        .andExpect(status().isOk())
                                        .andReturn().getResponse().getContentAsString();
                        UUID candidate = UUID.fromString(JsonPath.read(body, "$.userId"));
                        assertThat(seen.add(candidate)).as("each profile is shown only once").isTrue();
                        swipe(alex, candidate, i % 2 == 0).andExpect(status().isCreated());
                }

                assertThat(seen).isEqualTo(others);
                mvc.perform(get("/api/discover").header("Authorization", alex.auth()))
                                .andExpect(status().isNoContent());
        }

        @Test
        void discoveryOrderIsRandom() throws Exception {
                Account alex = account("alex");
                for (int i = 0; i < 5; i++) {
                        account("candidate" + i);
                }

                Set<String> firstCandidates = new HashSet<>();
                for (int i = 0; i < 20; i++) {
                        String body = mvc.perform(get("/api/discover").header("Authorization", alex.auth()))
                                        .andExpect(status().isOk())
                                        .andReturn().getResponse().getContentAsString();
                        firstCandidates.add(JsonPath.read(body, "$.userId"));
                }
                // With 5 candidates, 20 fixed-order draws would always return the same one.
                assertThat(firstCandidates).hasSizeGreaterThan(1);
        }

        @Test
        void swipesAreValidated() throws Exception {
                Account alex = account("alex");
                Account blake = account("blake");

                swipe(alex, alex.id(), true)
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.message").value("You can't swipe on yourself"));
                swipe(alex, UUID.randomUUID(), true)
                                .andExpect(status().isNotFound())
                                .andExpect(jsonPath("$.message").value("Profile not found"));
                swipe(alex, unverifiedAccountWithProfile("unverified"), true)
                                .andExpect(status().isNotFound());
                swipe(alex, accountWithoutPhoto("no-photo"), true)
                                .andExpect(status().isNotFound());

                swipe(alex, blake, true).andExpect(status().isCreated());
                swipe(alex, blake, false)
                                .andExpect(status().isConflict())
                                .andExpect(jsonPath("$.message").value("You've already swiped on this profile"));

                mvc.perform(post("/api/swipes").header("Authorization", alex.auth())
                                .contentType(MediaType.APPLICATION_JSON).content("{\"liked\":true}"))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.message").value("targetUserId must not be null"));
        }

        @Test
        void swipingRequiresACompleteProfileAndALogin() throws Exception {
                User noProfile = users.save(verifiedUser("no-profile"));
                String auth = "Bearer " + jwtService.issue(noProfile.getEmail());

                mvc.perform(get("/api/discover").header("Authorization", auth))
                                .andExpect(status().isForbidden())
                                .andExpect(jsonPath("$.message").value("Create your profile before swiping"));
                mvc.perform(post("/api/swipes").header("Authorization", auth)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(swipeBody(account("blake").id(), true)))
                                .andExpect(status().isForbidden());
                mvc.perform(get("/api/matches").header("Authorization", auth))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.length()").value(0));

                Account noPhoto = accountWithoutPhoto("no-photo");
                mvc.perform(get("/api/discover").header("Authorization", noPhoto.auth()))
                                .andExpect(status().isForbidden())
                                .andExpect(jsonPath("$.message")
                                                .value("Add at least one photo to your profile before swiping"));
                swipe(noPhoto, account("drew"), true)
                                .andExpect(status().isForbidden());

                for (String path : List.of("/api/discover", "/api/matches")) {
                        mvc.perform(get(path)).andExpect(status().isUnauthorized());
                }
                mvc.perform(post("/api/swipes").contentType(MediaType.APPLICATION_JSON)
                                .content(swipeBody(UUID.randomUUID(), true)))
                                .andExpect(status().isUnauthorized());
        }

        private Account account(String name) {
                User user = users.save(verifiedUser(name));
                profiles.save(profileWithPhoto(user.getId(), name));
                return new Account(user.getId(), name, "Bearer " + jwtService.issue(user.getEmail()));
        }

        private UUID unverifiedAccountWithProfile(String name) {
                User user = users.save(new User(name + "@charlotte.edu", "unused-hash"));
                profiles.save(profileWithPhoto(user.getId(), name));
                return user.getId();
        }

        /**
         * A verified user whose profile has no photos yet, i.e. an incomplete profile.
         */
        private Account accountWithoutPhoto(String name) {
                User user = users.save(verifiedUser(name));
                profiles.save(new Profile(user.getId(), name, null, List.of()));
                return new Account(user.getId(), name, "Bearer " + jwtService.issue(user.getEmail()));
        }

        private Profile profileWithPhoto(UUID userId, String name) {
                Profile profile = new Profile(userId, name, null, List.of());
                profile.addPhoto("https://img/" + name + ".jpg");
                return profile;
        }

        private User verifiedUser(String name) {
                User user = new User(name + "@charlotte.edu", "unused-hash");
                user.verifyEmail();
                return user;
        }

        private ResultActions swipe(Account swiper, Account target, boolean liked) throws Exception {
                return swipe(swiper, target.id(), liked);
        }

        private ResultActions swipe(Account swiper, UUID targetId, boolean liked) throws Exception {
                return mvc.perform(post("/api/swipes").header("Authorization", swiper.auth())
                                .contentType(MediaType.APPLICATION_JSON).content(swipeBody(targetId, liked)));
        }

        private String swipeBody(UUID targetId, boolean liked) {
                return "{\"targetUserId\":\"" + targetId + "\",\"liked\":" + liked + "}";
        }
}