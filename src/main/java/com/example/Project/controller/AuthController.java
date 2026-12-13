package com.example.Project.controller;

import com.example.Project.models.Gender;
import com.example.Project.models.User;
import com.example.Project.repository.UserRepository;
import com.example.Project.security.JwtUtil;
import com.example.Project.service.MailService;
import com.example.Project.service.RideService;
import com.example.Project.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;


@RestController
@RequestMapping("/auth")
public class AuthController {
    @Autowired
    private UserService userService;
    @Autowired
    private JwtUtil jwtUtil;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MailService mailService;
    @Autowired
    private RideService rideService;

    @PostMapping("/register")
    public ResponseEntity<String> register(@RequestParam String username, @RequestParam String email, @RequestParam String password, @RequestParam String gender) {
        username = username.trim();
        email = email.trim().toLowerCase(Locale.ROOT);
        if (username.isEmpty() || email.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body("Username, email and password are required");
        }
        if (userService.findByUsername(username) != null) {
            return ResponseEntity.badRequest().body("Username already taken");
        }
        if (userService.findByEmail(email) != null) {
            return ResponseEntity.badRequest().body("Email already registered");
        }
        if (password.length() > 12) {
            return ResponseEntity.badRequest().body("password should not exceed 12 characters");
        }
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(password);
        if (gender.equalsIgnoreCase("male")) {
            user.setGender(Gender.MALE);
        } else if (gender.equalsIgnoreCase("female")) {
            user.setGender(Gender.FEMALE);
        } else {
            return ResponseEntity.badRequest().body("Gender must be 'male' or 'female'");
        }

        int otp = userService.issueOtp(user);
        User saved = userService.register(user);

        // Save first, then email; if the email can't be sent, undo the registration.
        try {
            mailService.send(email, otp);
        } catch (RuntimeException e) {
            userRepository.delete(saved);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Could not send the OTP email. Please check the address and try again.");
        }
        return ResponseEntity.ok("User registered successfully" + "\nYour UserId is: " + saved.getId());
    }

    @PostMapping("/verify")
    public ResponseEntity<String> verify(@RequestParam String userId, @RequestParam int otp) {
        User u = userRepository.findById(userId).orElse(null);
        if (u == null) {
            return ResponseEntity.badRequest().body("User not found");
        }

        return switch (userService.verifyOtp(otp, u)) {
            case VERIFIED -> ResponseEntity.ok("Verified successfully");
            case ALREADY_VERIFIED -> ResponseEntity.badRequest().body("Verified already");
            case EXPIRED -> ResponseEntity.badRequest().body("OTP expired. Please request a new one.");
            case TOO_MANY_ATTEMPTS -> ResponseEntity.badRequest()
                    .body("Too many incorrect attempts. Please request a new OTP.");
            case WRONG_OTP -> ResponseEntity.badRequest().body("Incorrect OTP. "
                    + (UserService.OTP_MAX_ATTEMPTS - u.getOtpAttempts()) + " attempt(s) left.");
        };
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<String> resendOtp(@RequestParam String userId) {
        User u = userRepository.findById(userId).orElse(null);
        if (u == null) {
            return ResponseEntity.badRequest().body("User not found");
        }
        if (u.getOtp() == null) {
            return ResponseEntity.badRequest().body("Verified already");
        }
        long wait = userService.resendWaitSeconds(u);
        if (wait > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body("Please wait " + wait + " seconds before requesting a new OTP.");
        }
        int otp = userService.issueOtp(u);
        try {
            mailService.send(u.getEmail(), otp);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Could not send the OTP email. Please try again.");
        }
        userRepository.save(u);
        return ResponseEntity.ok("A new OTP has been sent to your email");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestParam String username, @RequestParam String password) {
        Map<String, Object> response = new HashMap<>();
        User user = userService.authenticate(username, password);
        if (user == null) {
            response.put("message", "Invalid credentials");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
        if (user.getOtp() != null) {
            // Password was correct, so it's safe to hand back the id the verify page needs.
            response.put("message", "Verify before login");
            response.put("userId", user.getId());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
        }
        response.put("token", jwtUtil.generateJwtToken(user.getId()));
        response.put("userId", user.getId());
        return ResponseEntity.ok(response);
    }

    /** Details of the logged-in user. userId is optional and must match the token if given. */
    @GetMapping("/getdetailes")
    public ResponseEntity<?> getdetailes(@RequestParam(required = false) String userId) {
        String currentUserId = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (userId != null && !userId.equals(currentUserId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can only view your own details");
        }
        User user = userRepository.findById(currentUserId).orElse(null);
        if (user == null) {
            return ResponseEntity.badRequest().body("User not found");
        }
        return ResponseEntity.ok(user); // password and OTP fields are @JsonIgnore
    }

    @PostMapping("/deleteaccount")
    public ResponseEntity<String> deleteAccount(@RequestParam String username, @RequestParam String password) {
        User user = userService.authenticate(username, password);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid credentials. Delete Failed");
        }
        if (rideService.inOngoingRide(user.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("You are in an ongoing ride. Complete it before deleting your account.");
        }
        // Completed rides keep the user's id so other riders' fare history stays intact.
        userRepository.delete(user);
        return ResponseEntity.ok("Account deleted successfully");
    }
}
