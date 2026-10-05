package com.nxtdoor.service;

import com.nxtdoor.dto.ProfileRequest;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.model.Profile;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.ProfileRepository;
import com.nxtdoor.repository.UserRepository;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {

    public static final int MAX_PHOTOS = 6;

    private final ProfileRepository profiles;
    private final UserRepository users;
    private final PhotoStorageService photoStorage;

    public ProfileService(ProfileRepository profiles, UserRepository users, PhotoStorageService photoStorage) {
        this.profiles = profiles;
        this.users = users;
        this.photoStorage = photoStorage;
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

    /** Checks the profile and photo limit before uploading, so rejected requests never reach Cloudinary. */
    public ProfileResponse addPhoto(String email, MultipartFile photo) {
        Profile profile = profileFor(email);
        if (profile.getPhotoUrls().size() >= MAX_PHOTOS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A profile can have at most " + MAX_PHOTOS + " photos");
        }
        profile.addPhoto(photoStorage.upload(photo));
        return ProfileResponse.from(profiles.save(profile));
    }

    public ProfileResponse removePhoto(String email, String photoUrl) {
        Profile profile = profileFor(email);
        if (!profile.removePhoto(photoUrl)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found on this profile");
        }
        return ProfileResponse.from(profiles.save(profile));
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