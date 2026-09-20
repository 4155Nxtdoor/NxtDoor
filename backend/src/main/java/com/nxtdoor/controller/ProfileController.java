package com.nxtdoor.controller;

import com.nxtdoor.dto.ProfileRequest;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.service.PhotoStorageService;
import com.nxtdoor.service.ProfileService;
import jakarta.validation.Valid;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;
    private final PhotoStorageService photoStorage;

    public ProfileController(ProfileService profileService, PhotoStorageService photoStorage) {
        this.profileService = profileService;
        this.photoStorage = photoStorage;
    }

    @GetMapping
    public ProfileResponse get(Authentication authentication) {
        return profileService.get(authentication.getName());
    }

    @PutMapping
    public ProfileResponse save(Authentication authentication, @Valid @RequestBody ProfileRequest request) {
        return profileService.save(authentication.getName(), request);
    }

    @PostMapping(value = "/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadPhoto(Authentication authentication, @RequestPart MultipartFile photo)
            throws IOException {
        profileService.addPhoto(authentication.getName(), photoStorage.upload(photo));
        return profileService.get(authentication.getName());
    }
}