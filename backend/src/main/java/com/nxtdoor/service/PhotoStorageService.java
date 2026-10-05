package com.nxtdoor.service;

import org.springframework.web.multipart.MultipartFile;

public interface PhotoStorageService {
    /** Stores the image and returns its public URL. */
    String upload(MultipartFile photo);
}
