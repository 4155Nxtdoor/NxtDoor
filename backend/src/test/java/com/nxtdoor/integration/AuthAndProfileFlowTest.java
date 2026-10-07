package com.nxtdoor.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.nxtdoor.service.PhotoStorageService;
import com.nxtdoor.service.ProfileService;
import com.nxtdoor.service.VerificationEmailService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.multipart.MultipartFile;

@AutoConfigureMockMvc
class AuthAndProfileFlowTest extends NxtDoorIntegrationTest {

    private static final String EMAIL = "student@charlotte.edu";
    private static final String PASSWORD = "password123";

    @Autowired
    private MockMvc mvc;
    @MockitoBean
    private VerificationEmailService emailService;
    @MockitoBean
    private PhotoStorageService photoStorage;

    @Test
    void userCanRegisterVerifyAndLogIn() throws Exception {
        register(EMAIL).andExpect(status().isCreated());

        login(EMAIL, PASSWORD)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Please verify your email before logging in"));

        mvc.perform(post("/api/auth/verify").param("token", lastSentToken(1)))
                .andExpect(status().isOk());

        login(EMAIL, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void errorsExplainWhatWentWrong() throws Exception {
        register("student@gmail.com")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A @charlotte.edu email is required"));

        login("student@gmail.com", PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A @charlotte.edu email is required"));

        register(EMAIL).andExpect(status().isCreated());
        register(EMAIL)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("An account already exists for this email"));

        login(EMAIL, "wrong-password")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Incorrect email or password"));

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"short@charlotte.edu\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("password size must be between 8 and 100"));
    }

    @Test
    void resendingVerificationReplacesTheOldLink() throws Exception {
        register(EMAIL).andExpect(status().isCreated());
        String firstToken = lastSentToken(1);

        mvc.perform(post("/api/auth/resend-verification").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + EMAIL + "\"}"))
                .andExpect(status().isOk());
        String secondToken = lastSentToken(2);

        assertThat(secondToken).isNotEqualTo(firstToken);
        mvc.perform(post("/api/auth/verify").param("token", firstToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid verification token"));
        mvc.perform(post("/api/auth/verify").param("token", secondToken))
                .andExpect(status().isOk());
    }

    @Test
    void profileRoutesRequireAValidToken() throws Exception {
        mvc.perform(get("/api/profile")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/profile").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userCanBuildAProfileWithOrderedPhotos() throws Exception {
        String auth = "Bearer " + verifiedUserToken();

        mvc.perform(get("/api/profile").header("Authorization", auth))
                .andExpect(status().isNotFound());

        mvc.perform(put("/api/profile").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sam\",\"bio\":\"Hi\",\"interests\":[\"Hiking\",\" hiking \",\"Chess\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.interests.length()").value(2))
                .andExpect(jsonPath("$.interests[0]").value("Hiking"))
                .andExpect(jsonPath("$.interests[1]").value("Chess"));

        when(photoStorage.upload(any(MultipartFile.class)))
                .thenReturn("https://img/z.jpg", "https://img/a.jpg", "https://img/m.jpg");
        for (int i = 0; i < 3; i++) {
            uploadPhoto(auth).andExpect(status().isOk());
        }
        mvc.perform(delete("/api/profile/photos").header("Authorization", auth).param("url", "https://img/a.jpg"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/profile").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Sam"))
                .andExpect(jsonPath("$.photoUrls.length()").value(2))
                .andExpect(jsonPath("$.photoUrls[0]").value("https://img/z.jpg"))
                .andExpect(jsonPath("$.photoUrls[1]").value("https://img/m.jpg"));
    }

    @Test
    void photoLimitIsEnforcedBeforeUploading() throws Exception {
        String auth = "Bearer " + verifiedUserToken();
        mvc.perform(put("/api/profile").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sam\"}"))
                .andExpect(status().isOk());
        when(photoStorage.upload(any(MultipartFile.class)))
                .thenAnswer(invocation -> "https://img/" + System.nanoTime() + ".jpg");

        for (int i = 0; i < ProfileService.MAX_PHOTOS; i++) {
            uploadPhoto(auth).andExpect(status().isOk());
        }
        uploadPhoto(auth)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A profile can have at most 6 photos"));
        verify(photoStorage, times(ProfileService.MAX_PHOTOS)).upload(any(MultipartFile.class));
    }

    private String verifiedUserToken() throws Exception {
        register(EMAIL).andExpect(status().isCreated());
        mvc.perform(post("/api/auth/verify").param("token", lastSentToken(1))).andExpect(status().isOk());
        String body = login(EMAIL, PASSWORD).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private String lastSentToken(int expectedSends) {
        ArgumentCaptor<String> token = ArgumentCaptor.forClass(String.class);
        verify(emailService, times(expectedSends)).sendVerification(eq(EMAIL), token.capture());
        return token.getValue();
    }

    private ResultActions register(String email) throws Exception {
        return mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"));
    }

    private ResultActions login(String email, String password)
            throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    private ResultActions uploadPhoto(String auth) throws Exception {
        var photo = new MockMultipartFile("photo", "photo.jpg", "image/jpeg", new byte[] {1, 2, 3});
        return mvc.perform(multipart("/api/profile/photos").file(photo).header("Authorization", auth));
    }
}
