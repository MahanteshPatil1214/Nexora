package com.nexora.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "unit-test-signing-key-" + "0".repeat(20);
    private static final String OTHER_SECRET = "other-unit-test-key-" + "1".repeat(20);

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, 60);
    }

    @Test
    void generateToken_containsSubjectIdRoleAndExpiry() {
        String token = jwtService.generateToken(user());

        Claims claims = parse(token, key(SECRET));

        assertThat(claims.getSubject()).isEqualTo("asha@example.com");
        assertThat(((Number) claims.get("uid")).longValue()).isEqualTo(7L);
        assertThat(claims.get("role", String.class)).isEqualTo("REQUESTER");
        assertThat(((Number) claims.get("tv")).intValue()).isZero();
        assertThat(claims.getExpiration()).isAfter(new Date());
        assertThat(jwtService.getExpirationSeconds()).isEqualTo(3600);
    }

    @Test
    void isTokenValid_falseWhenUserTokenVersionHasChanged() {
        User user = user();
        String token = jwtService.generateToken(user);

        user.incrementTokenVersion();

        assertThat(jwtService.isTokenValid(token, new AppUserPrincipal(user))).isFalse();
    }

    @Test
    void isTokenValid_falseForTokenWithoutTokenVersionClaim() {
        String legacy = Jwts.builder()
                .subject("asha@example.com")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key(SECRET))
                .compact();

        assertThat(jwtService.isTokenValid(legacy, new AppUserPrincipal(user()))).isFalse();
    }

    @Test
    void isTokenValid_trueForMatchingUser() {
        String token = jwtService.generateToken(user());

        assertThat(jwtService.isTokenValid(token, new AppUserPrincipal(user()))).isTrue();
    }

    @Test
    void isTokenValid_falseForDifferentUser() {
        String token = jwtService.generateToken(user());
        User other = new User("Ravi", "ravi@example.com", "hash", Role.TECHNICIAN);
        other.setId(8L);

        assertThat(jwtService.isTokenValid(token, new AppUserPrincipal(other))).isFalse();
    }

    @Test
    void isTokenValid_falseForTamperedToken() {
        String token = jwtService.generateToken(user());
        String[] parts = token.split("\\.");
        char[] payload = parts[1].toCharArray();
        payload[0] = payload[0] == 'e' ? 'f' : 'e';
        String tampered = parts[0] + "." + new String(payload) + "." + parts[2];

        assertThat(jwtService.isTokenValid(tampered, new AppUserPrincipal(user()))).isFalse();
    }

    @Test
    void isTokenValid_falseForExpiredToken() {
        String expired = Jwts.builder()
                .subject("asha@example.com")
                .issuedAt(new Date(System.currentTimeMillis() - 120_000))
                .expiration(new Date(System.currentTimeMillis() - 60_000))
                .signWith(key(SECRET))
                .compact();

        assertThat(jwtService.isTokenValid(expired, new AppUserPrincipal(user()))).isFalse();
    }

    @Test
    void isTokenValid_falseForTokenSignedWithDifferentKey() {
        String foreign = Jwts.builder()
                .subject("asha@example.com")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key(OTHER_SECRET))
                .compact();

        assertThat(jwtService.isTokenValid(foreign, new AppUserPrincipal(user()))).isFalse();
    }

    @Test
    void extractUsername_returnsSubjectOrThrowsForInvalidToken() {
        String token = jwtService.generateToken(user());

        assertThat(jwtService.extractUsername(token)).isEqualTo("asha@example.com");
        assertThatThrownBy(() -> jwtService.extractUsername("not-a-jwt")).isInstanceOf(JwtException.class);
    }

    @Test
    void constructor_rejectsShortSecretAndNonPositiveExpiry() {
        assertThatThrownBy(() -> new JwtService("too-short", 60)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService(SECRET, 0)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void constructor_usesEphemeralRandomKeyWhenSecretIsBlank() {
        JwtService ephemeral = new JwtService("   ", 60);
        JwtService otherEphemeral = new JwtService("", 60);
        User user = user();

        String token = ephemeral.generateToken(user);

        assertThat(ephemeral.isTokenValid(token, new AppUserPrincipal(user))).isTrue();
        assertThat(otherEphemeral.isTokenValid(token, new AppUserPrincipal(user))).isFalse();
    }

    private static User user() {
        User user = new User("Asha", "asha@example.com", "hash", Role.REQUESTER);
        user.setId(7L);
        user.setActive(true);
        return user;
    }

    private static SecretKey key(String secret) {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    private static Claims parse(String token, SecretKey key) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
