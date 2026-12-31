package com.nexora.service;

import com.nexora.entity.RefreshToken;
import com.nexora.entity.User;
import com.nexora.exception.InvalidRefreshTokenException;
import com.nexora.repository.RefreshTokenRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.ClientRequestInfo;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Issues, rotates and revokes opaque refresh tokens. Only the SHA-256 hash of
 * each token is stored, so a database leak does not expose usable tokens.
 */
@Service
public class RefreshTokenService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 48;

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final long refreshExpirationSeconds;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository,
                               UserRepository userRepository,
                               @Value("${nexora.jwt.refresh-expiration-days:14}") long refreshExpirationDays) {
        if (refreshExpirationDays <= 0) {
            throw new IllegalArgumentException("nexora.jwt.refresh-expiration-days must be positive");
        }
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.refreshExpirationSeconds = refreshExpirationDays * 24 * 60 * 60;
    }

    public long getRefreshExpirationSeconds() {
        return refreshExpirationSeconds;
    }

    @Transactional
    public IssuedRefreshToken issue(User user, String ipAddress, String userAgent) {
        String rawToken = generateRawToken();
        LocalDateTime now = LocalDateTime.now();
        RefreshToken entity = new RefreshToken(
                user,
                hash(rawToken),
                now.plusSeconds(refreshExpirationSeconds),
                ClientRequestInfo.truncate(ipAddress, 64),
                ClientRequestInfo.truncate(userAgent, 255)
        );
        refreshTokenRepository.save(entity);
        return new IssuedRefreshToken(rawToken, refreshExpirationSeconds);
    }

    /**
     * Validates and rotates a refresh token. Using an already revoked token is
     * treated as token theft: every active refresh token for that user is
     * revoked immediately. The revocation must commit even though an
     * exception is thrown afterwards, hence noRollbackFor.
     */
    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public RotatedToken rotate(String rawToken, String ipAddress, String userAgent) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidRefreshTokenException("Refresh token is missing or invalid");
        }
        RefreshToken current = refreshTokenRepository.findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new InvalidRefreshTokenException("Refresh token is invalid or expired"));
        LocalDateTime now = LocalDateTime.now();
        User user = current.getUser();
        if (current.isRevoked()) {
            if (user != null) {
                refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);
                // Also invalidate every access token issued before this point.
                user.incrementTokenVersion();
                userRepository.save(user);
            }
            throw new InvalidRefreshTokenException("Refresh token has been revoked. Please sign in again.");
        }
        if (current.isExpired(now)) {
            current.setRevokedAt(now);
            refreshTokenRepository.save(current);
            throw new InvalidRefreshTokenException("Refresh token has expired. Please sign in again.");
        }
        if (user == null || !Boolean.TRUE.equals(user.getActive())) {
            current.setRevokedAt(now);
            refreshTokenRepository.save(current);
            throw new InvalidRefreshTokenException("Account is no longer active. Please sign in again.");
        }

        String newRawToken = generateRawToken();
        String newHash = hash(newRawToken);
        RefreshToken replacement = new RefreshToken(
                user,
                newHash,
                now.plusSeconds(refreshExpirationSeconds),
                ClientRequestInfo.truncate(ipAddress, 64),
                ClientRequestInfo.truncate(userAgent, 255)
        );
        refreshTokenRepository.save(replacement);
        current.setRevokedAt(now);
        current.setReplacedByHash(newHash);
        refreshTokenRepository.save(current);
        return new RotatedToken(newRawToken, refreshExpirationSeconds, user);
    }

    /**
     * Revokes a single refresh token. Idempotent and returns the token owner
     * when the token was recognised (used for audit logging on logout).
     */
    @Transactional
    public Optional<User> revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return Optional.empty();
        }
        Optional<RefreshToken> found = refreshTokenRepository.findByTokenHash(hash(rawToken));
        if (found.isEmpty()) {
            return Optional.empty();
        }
        RefreshToken token = found.get();
        if (!token.isRevoked()) {
            token.setRevokedAt(LocalDateTime.now());
            refreshTokenRepository.save(token);
        }
        return Optional.ofNullable(token.getUser());
    }

    @Transactional
    public void revokeAllForUser(Long userId) {
        refreshTokenRepository.revokeAllActiveByUserId(userId, LocalDateTime.now());
    }

    @Transactional
    public int purgeExpiredAndRevoked(Duration retention) {
        return refreshTokenRepository.deleteExpiredOrRevokedBefore(LocalDateTime.now().minus(retention));
    }

    static String hash(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }

    private static String generateRawToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public record IssuedRefreshToken(String token, long expiresInSeconds) {
    }

    public record RotatedToken(String refreshToken, long refreshExpiresInSeconds, User user) {
    }
}
