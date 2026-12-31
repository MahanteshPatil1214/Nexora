package com.nexora.security;

import com.nexora.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey signingKey;
    private final long expirationSeconds;

    public JwtService(@Value("${nexora.jwt.secret:}") String secret,
                      @Value("${nexora.jwt.expiration-minutes:60}") long expirationMinutes) {
        if (expirationMinutes <= 0) {
            throw new IllegalArgumentException("nexora.jwt.expiration-minutes must be positive");
        }
        if (secret == null || secret.isBlank()) {
            byte[] ephemeralKey = new byte[64];
            new SecureRandom().nextBytes(ephemeralKey);
            this.signingKey = Keys.hmacShaKeyFor(ephemeralKey);
            log.warn("JWT_SECRET is not configured; using an ephemeral random signing key. "
                    + "Tokens become invalid when the backend restarts. Set JWT_SECRET in .env "
                    + "for shared or production deployments.");
        } else {
            if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
                throw new IllegalArgumentException("nexora.jwt.secret must be at least 32 bytes long");
            }
            this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        }
        this.expirationSeconds = expirationMinutes * 60;
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationSeconds * 1000);
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("uid", user.getId())
                .claim("role", user.getRole().name())
                .claim("tv", user.getTokenVersion())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    /**
     * Checks that the token is signed with our key, has not expired, was
     * issued for the given user and still matches the user's token version.
     * Bumping users.token_version (for example after a password change)
     * therefore revokes every access token issued before the change.
     */
    public boolean isTokenValid(String token, UserDetails userDetails) {
        if (!(userDetails instanceof AppUserPrincipal principal)) {
            return false;
        }
        try {
            Claims claims = parseClaims(token);
            Object tokenVersion = claims.get("tv");
            return claims.getSubject() != null
                    && claims.getSubject().equalsIgnoreCase(userDetails.getUsername())
                    && claims.getExpiration() != null
                    && claims.getExpiration().after(new Date())
                    && tokenVersion instanceof Number version
                    && version.intValue() == principal.getTokenVersion();
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
