package com.blogmanager.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @Email(message = "Email must be valid")
    private String email;

    private String firstName;

    private String lastName;

    private String bio;

    private String avatarUrl;

    @Size(min = 6, max = 100, message = "Password must be between 6 and 100 characters")
    private String newPassword;

    private String currentPassword;
}
