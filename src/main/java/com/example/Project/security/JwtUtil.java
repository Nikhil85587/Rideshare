package com.example.Project.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtUtil {
    private final SecretKey key;
    private final long jwtExpirationMs;

    public JwtUtil(@Value("${jwt.secret}") String base64Secret,
                   @Value("${jwt.expiration-ms:86400000}") long jwtExpirationMs) {
        // hmacShaKeyFor rejects keys shorter than 256 bits; HS512 needs 512 bits.
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(base64Secret));
        this.jwtExpirationMs = jwtExpirationMs;
    }

    public String generateJwtToken(String userid) {
        Date now = new Date();
        return Jwts.builder()
                .setSubject(userid)
                .setIssuedAt(now)
                .setExpiration(new Date(now.getTime() + jwtExpirationMs))
                .signWith(key, SignatureAlgorithm.HS512)
                .compact();
    }

    private Claims parse(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token).getBody();
    }

    public String getUserIDFromJwtToken(String token) {
        return parse(token).getSubject();
    }

    public boolean validateJwtToken(String authToken) {
        try {
            parse(authToken);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
