package com.example.Project.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;


@Document(collection = "Users")
@Data
@NoArgsConstructor
public class User {
    @Id
    private String id;
    private String username;
    @JsonIgnore
    private String password;
    private Gender gender;
    private String email;

    // OTP state. otp == null means the account is verified.
    @JsonIgnore
    private Integer otp;
    @JsonIgnore
    private Instant otpExpiresAt;
    @JsonIgnore
    private Instant otpSentAt;
    @JsonIgnore
    private int otpAttempts;
}
