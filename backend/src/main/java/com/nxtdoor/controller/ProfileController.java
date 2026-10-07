package com.nxtdoor.controller;

import com.nxtdoor.dto.ProfileRequest;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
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
    public ProfileResponse uploadPhoto(Authentication authentication, @RequestPart MultipartFile photo) {
        return profileService.addPhoto(authentication.getName(), photo);
    }

    @DeleteMapping("/photos")
    public ProfileResponse deletePhoto(Authentication authentication, @RequestParam String url) {
        return profileService.removePhoto(authentication.getName(), url);
    }
}
