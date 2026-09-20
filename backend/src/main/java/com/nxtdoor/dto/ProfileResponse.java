package com.nxtdoor.dto;

import com.nxtdoor.model.Profile;
import java.util.List;
import java.util.UUID;

public record ProfileResponse(UUID id, UUID userId, String name, String bio,
                              List<String> interests, List<String> photoUrls) {
    public static ProfileResponse from(Profile profile) {
        return new ProfileResponse(profile.getId(), profile.getUserId(), profile.getName(),
                profile.getBio(), profile.getInterests(), profile.getPhotoUrls());
    }
}