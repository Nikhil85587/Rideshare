package com.example.Project.security;

import com.example.Project.controller.AppController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Endpoints that work without a token (they check credentials themselves)
                        .requestMatchers(
                                "/auth/register",
                                "/auth/verify",
                                "/auth/resend-otp",
                                "/auth/login",
                                "/auth/deleteaccount"
                        ).permitAll()
                        // The React app: its page routes, build assets and photos.
                        // Pages check for a token themselves; the data they load needs one.
                        .requestMatchers(AppController.SPA_ROUTES).permitAll()
                        .requestMatchers("/index.html", "/assets/**", "/photos/**", "/favicon.svg", "/error").permitAll()
                        // Everything else (/rides/**, /auth/getdetailes, ...) needs a valid JWT
                        .anyRequest().authenticated()
                )
                // Missing or invalid token -> 401 instead of an empty 403
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
