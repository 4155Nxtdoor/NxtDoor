package com.nxtdoor.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CloudinaryPhotoStorageService implements PhotoStorageService {

    private final Cloudinary cloudinary;

    public CloudinaryPhotoStorageService(
            @Value("${nxtdoor.cloudinary.cloud-name:}") String cloudName,
            @Value("${nxtdoor.cloudinary.api-key:}") String apiKey,
            @Value("${nxtdoor.cloudinary.api-secret:}") String apiSecret) {
        this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName,
                "api_key", apiKey,
                "api_secret", apiSecret,
                "secure", true));
    }

    @Override
    public String upload(MultipartFile photo) {
        if (photo.isEmpty() || photo.getContentType() == null || !photo.getContentType().startsWith("image/")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A non-empty image file is required");
        }
        try {
            Map<?, ?> result = cloudinary.uploader().upload(photo.getBytes(), ObjectUtils.asMap(
                    "folder", "nxtdoor/profiles",
                    "resource_type", "image"));
            return result.get("secure_url").toString();
        } catch (IOException | RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Photo upload failed, please try again",
                    exception);
        }
    }
}