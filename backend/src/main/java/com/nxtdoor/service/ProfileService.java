package com.nxtdoor.service;

import com.nxtdoor.dto.ProfileRequest;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.model.Profile;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.ProfileRepository;
import com.nxtdoor.repository.UserRepository;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {

    private final ProfileRepository profiles;
    private final UserRepository users;

    public ProfileService(ProfileRepository profiles, UserRepository users) {
        this.profiles = profiles;
        this.users = users;
    }

    public ProfileResponse get(String email) {
        return ProfileResponse.from(profileFor(email));
    }

    public ProfileResponse save(String email, ProfileRequest request) {
        User user = userFor(email);
        Profile profile = profiles.findByUserId(user.getId())
                .map(existing -> {
                    existing.update(request.name(), request.bio(), request.interests());
                    return existing;
                })
                .orElseGet(() -> new Profile(user.getId(), request.name(), request.bio(), request.interests()));
        return ProfileResponse.from(profiles.save(profile));
    }

    public void addPhoto(String email, String photoUrl) {
        Profile profile = profileFor(email);
        profile.addPhoto(photoUrl);
        profiles.save(profile);
    }

    private Profile profileFor(String email) {
        return profiles.findByUserId(userFor(email).getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found"));
    }

    private User userFor(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}