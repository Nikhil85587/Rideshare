package com.example.Project.service;

import com.example.Project.models.User;
import com.example.Project.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;

@Service
public class UserService {
    public static final Duration OTP_TTL = Duration.ofMinutes(5);
    public static final Duration OTP_RESEND_COOLDOWN = Duration.ofSeconds(60);
    public static final int OTP_MAX_ATTEMPTS = 5;

    public enum VerifyResult { VERIFIED, ALREADY_VERIFIED, WRONG_OTP, EXPIRED, TOO_MANY_ATTEMPTS }

    private final SecureRandom random = new SecureRandom();

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    public User register(User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    /** Puts a fresh 4-digit OTP on the user (not saved) and returns it. */
    public int issueOtp(User u) {
        int otp = 1000 + random.nextInt(9000);
        Instant now = Instant.now();
        u.setOtp(otp);
        u.setOtpSentAt(now);
        u.setOtpExpiresAt(now.plus(OTP_TTL));
        u.setOtpAttempts(0);
        return otp;
    }

    /** Seconds the user must still wait before another OTP can be sent; 0 if allowed now. */
    public long resendWaitSeconds(User u) {
        if (u.getOtpSentAt() == null) {
            return 0;
        }
        Instant allowedAt = u.getOtpSentAt().plus(OTP_RESEND_COOLDOWN);
        long wait = Duration.between(Instant.now(), allowedAt).getSeconds();
        return Math.max(0, wait);
    }

    public VerifyResult verifyOtp(int otp, User u) {
        Integer storedOtp = u.getOtp();
        if (storedOtp == null) {
            return VerifyResult.ALREADY_VERIFIED;
        }
        if (u.getOtpAttempts() >= OTP_MAX_ATTEMPTS) {
            return VerifyResult.TOO_MANY_ATTEMPTS;
        }
        // Accounts created before expiry existed have no expiry: treat them as expired.
        if (u.getOtpExpiresAt() == null || Instant.now().isAfter(u.getOtpExpiresAt())) {
            return VerifyResult.EXPIRED;
        }
        if (otp != storedOtp) {
            u.setOtpAttempts(u.getOtpAttempts() + 1);
            userRepository.save(u);
            return u.getOtpAttempts() >= OTP_MAX_ATTEMPTS ? VerifyResult.TOO_MANY_ATTEMPTS : VerifyResult.WRONG_OTP;
        }

        u.setOtp(null);
        u.setOtpExpiresAt(null);
        u.setOtpSentAt(null);
        u.setOtpAttempts(0);
        userRepository.save(u);
        return VerifyResult.VERIFIED;
    }

    public User authenticate(String username, String password) {
        User user = userRepository.findByUsername(username).orElse(null);
        if (user != null && passwordEncoder.matches(password, user.getPassword())) {
            return user;
        }
        return null;
    }

    public User findByUsername(String username) {
        return userRepository.findByUsername(username).orElse(null);
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email).orElse(null);
    }
}
