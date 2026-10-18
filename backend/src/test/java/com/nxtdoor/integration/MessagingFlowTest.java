package com.nxtdoor.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nxtdoor.model.User;
import com.nxtdoor.repository.MatchRepository;
import com.nxtdoor.repository.UserRepository;
import com.nxtdoor.service.JwtService;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

@AutoConfigureMockMvc
class MessagingFlowTest extends NxtDoorIntegrationTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private MatchRepository matches;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private TransactionTemplate transactions;

    /** A signed-in test account; {@code auth} is its Authorization header value. */
    private record Account(UUID id, String auth) {
    }

    @Test
    void matchedUsersCanExchangeMessagesInOrder() throws Exception {
        Account alex = account("alex");
        Account blake = account("blake");
        UUID match = match(alex, blake);

        send(alex, match, "Hey! Want to go climbing?")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.body").value("Hey! Want to go climbing?"))
                .andExpect(jsonPath("$.senderId").value(alex.id().toString()))
                .andExpect(jsonPath("$.matchId").value(match.toString()))
                .andExpect(jsonPath("$.mine").value(true))
                .andExpect(jsonPath("$.sentAt").isNotEmpty());
        send(blake, match, "  Sure, Saturday?  ").andExpect(status().isCreated());
        send(alex, match, "Works for me").andExpect(status().isCreated());

        conversation(blake, match)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].body").value("Hey! Want to go climbing?"))
                .andExpect(jsonPath("$[0].mine").value(false))
                .andExpect(jsonPath("$[1].body").value("Sure, Saturday?"))
                .andExpect(jsonPath("$[1].mine").value(true))
                .andExpect(jsonPath("$[2].body").value("Works for me"));
        conversation(alex, match)
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].mine").value(true))
                .andExpect(jsonPath("$[1].mine").value(false));
    }

    @Test
    void aNewMatchStartsWithAnEmptyConversation() throws Exception {
        Account alex = account("alex");
        UUID match = match(alex, account("blake"));

        conversation(alex, match)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void conversationsAreSeparatePerMatch() throws Exception {
        Account alex = account("alex");
        UUID withBlake = match(alex, account("blake"));
        UUID withCasey = match(alex, account("casey"));

        send(alex, withBlake, "Hi Blake");
        send(alex, withCasey, "Hi Casey");

        conversation(alex, withBlake)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].body").value("Hi Blake"));
    }

    @Test
    void onlyTheTwoMatchedUsersCanReadOrSend() throws Exception {
        Account alex = account("alex");
        Account blake = account("blake");
        Account outsider = account("outsider");
        UUID match = match(alex, blake);
        send(alex, match, "Private").andExpect(status().isCreated());

        conversation(outsider, match)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Match not found"));
        send(outsider, match, "Let me in")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Match not found"));

        UUID unknown = UUID.randomUUID();
        conversation(alex, unknown).andExpect(status().isNotFound());
        send(alex, unknown, "Hello?").andExpect(status().isNotFound());

        conversation(alex, match).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void messagesAreValidated() throws Exception {
        Account alex = account("alex");
        UUID match = match(alex, account("blake"));

        send(alex, match, "   ")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("body must not be blank"));
        send(alex, match, "x".repeat(1001))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("body size must be between 0 and 1000"));
        send(alex, match, "x".repeat(1000)).andExpect(status().isCreated());

        mvc.perform(get("/api/matches/not-a-uuid/messages").header("Authorization", alex.auth()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void messagingRequiresALogin() throws Exception {
        UUID match = match(account("alex"), account("blake"));

        mvc.perform(get("/api/matches/" + match + "/messages"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/matches/" + match + "/messages")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"hi\"}"))
                .andExpect(status().isUnauthorized());
    }

    private Account account(String name) {
        User user = new User(name + "@charlotte.edu", "unused-hash");
        user.verifyEmail();
        user = users.save(user);
        return new Account(user.getId(), "Bearer " + jwtService.issue(user.getEmail()));
    }

    private UUID match(Account a, Account b) {
        transactions.executeWithoutResult(tx -> matches.createIfAbsent(a.id(), b.id()));
        return matches.findByPair(a.id(), b.id()).orElseThrow().getId();
    }

    private ResultActions send(Account sender, UUID matchId, String body) throws Exception {
        String json = "{\"body\":\"" + body + "\"}";
        return mvc.perform(post("/api/matches/" + matchId + "/messages").header("Authorization", sender.auth())
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions conversation(Account viewer, UUID matchId) throws Exception {
        return mvc.perform(get("/api/matches/" + matchId + "/messages").header("Authorization", viewer.auth()));
    }
}
