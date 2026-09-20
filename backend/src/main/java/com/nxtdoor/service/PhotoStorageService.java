package com.nxtdoor.service;

import java.io.IOException;
import org.springframework.web.multipart.MultipartFile;

public interface PhotoStorageService {
    String upload(MultipartFile photo) throws IOException;
}