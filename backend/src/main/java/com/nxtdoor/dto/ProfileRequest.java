package com.nxtdoor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record ProfileRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 500) String bio,
        List<@Size(max = 50) String> interests) {
}