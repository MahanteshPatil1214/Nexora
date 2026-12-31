package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.entity.RefreshToken;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.InvalidRefreshTokenException;
import com.nexora.repository.RefreshTokenRepository;
import com.nexora.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private UserRepository userRepository;

    private RefreshTokenService service;

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(refreshTokenRepository, userRepository, 14);
    }

    @Test
    void issue_storesOnlyHashAndMetadata() {
        User user = user();

        RefreshTokenService.IssuedRefreshToken issued = service.issue(user, " 203.0.113.5 ", " test-agent ");

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());
        RefreshToken saved = captor.getValue();
        assertThat(issued.token()).isNotBlank();
        assertThat(issued.expiresInSeconds()).isEqualTo(14L * 24 * 60 * 60);
        assertThat(saved.getTokenHash()).isEqualTo(RefreshTokenService.hash(issued.token()));
        assertThat(saved.getTokenHash()).isNotEqualTo(issued.token());
        assertThat(saved.getTokenHash()).hasSize(64);
        assertThat(saved.getIpAddress()).isEqualTo("203.0.113.5");
        assertThat(saved.getUserAgent()).isEqualTo("test-agent");
        assertThat(saved.getExpiresAt()).isAfter(LocalDateTime.now().plusDays(13));
        assertThat(saved.getRevokedAt()).isNull();
    }

    @Test
    void rotate_validTokenRevokesOldAndIssuesReplacement() {
        User user = user();
        String oldToken = "old-refresh-token";
        RefreshToken current = new RefreshToken(user, RefreshTokenService.hash(oldToken),
                LocalDateTime.now().plusDays(1), null, null);
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash(oldToken)))
                .thenReturn(Optional.of(current));

        RefreshTokenService.RotatedToken rotated = service.rotate(oldToken, "203.0.113.5", "agent");

        assertThat(rotated.user()).isSameAs(user);
        assertThat(rotated.refreshToken()).isNotBlank().isNotEqualTo(oldToken);
        assertThat(rotated.refreshExpiresInSeconds()).isEqualTo(14L * 24 * 60 * 60);
        assertThat(current.getRevokedAt()).isNotNull();
        assertThat(current.getReplacedByHash()).isEqualTo(RefreshTokenService.hash(rotated.refreshToken()));
        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        assertThat(captor.getAllValues().get(0).getTokenHash())
                .isEqualTo(RefreshTokenService.hash(rotated.refreshToken()));
    }

    @Test
    void rotate_reusedRevokedTokenRevokesAllActiveTokensForUser() {
        User user = user();
        RefreshToken revoked = new RefreshToken(user, RefreshTokenService.hash("revoked"),
                LocalDateTime.now().plusDays(1), null, null);
        revoked.setRevokedAt(LocalDateTime.now().minusMinutes(1));
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("revoked")))
                .thenReturn(Optional.of(revoked));

        assertThatThrownBy(() -> service.rotate("revoked", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessageContaining("revoked");

        verify(refreshTokenRepository).revokeAllActiveByUserId(org.mockito.ArgumentMatchers.eq(7L), any());
        verify(refreshTokenRepository, never()).save(any());
        // Access tokens issued before the reuse are invalidated as well.
        assertThat(user.getTokenVersion()).isEqualTo(1);
        verify(userRepository).save(user);
    }

    @Test
    void rotate_expiredTokenIsRevokedAndRejected() {
        User user = user();
        RefreshToken expired = new RefreshToken(user, RefreshTokenService.hash("expired"),
                LocalDateTime.now().minusSeconds(1), null, null);
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("expired")))
                .thenReturn(Optional.of(expired));

        assertThatThrownBy(() -> service.rotate("expired", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessageContaining("expired");

        assertThat(expired.getRevokedAt()).isNotNull();
        verify(refreshTokenRepository).save(expired);
    }

    @Test
    void rotate_inactiveUserIsRejectedAndTokenRevoked() {
        User user = user();
        user.setActive(false);
        RefreshToken token = new RefreshToken(user, RefreshTokenService.hash("token"),
                LocalDateTime.now().plusDays(1), null, null);
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("token")))
                .thenReturn(Optional.of(token));

        assertThatThrownBy(() -> service.rotate("token", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessageContaining("no longer active");

        assertThat(token.getRevokedAt()).isNotNull();
        verify(refreshTokenRepository).save(token);
    }

    @Test
    void rotate_unknownOrBlankTokenIsRejected() {
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("unknown")))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.rotate("unknown", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotate("  ", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class);

        verify(refreshTokenRepository).findByTokenHash(RefreshTokenService.hash("unknown"));
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void revoke_marksTokenRevokedOnceAndReturnsOwner() {
        User user = user();
        RefreshToken token = new RefreshToken(user, RefreshTokenService.hash("token"),
                LocalDateTime.now().plusDays(1), null, null);
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("token")))
                .thenReturn(Optional.of(token));

        Optional<User> owner = service.revoke("token");

        assertThat(owner).containsSame(user);
        assertThat(token.getRevokedAt()).isNotNull();
        verify(refreshTokenRepository).save(token);
    }

    @Test
    void revoke_unknownOrBlankTokenIsNoOp() {
        when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash("unknown")))
                .thenReturn(Optional.empty());

        assertThat(service.revoke(null)).isEmpty();
        assertThat(service.revoke("unknown")).isEmpty();

        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void hash_isDeterministicSha256Hex() {
        String hash = RefreshTokenService.hash("token");

        assertThat(hash).hasSize(64).matches("[0-9a-f]{64}");
        assertThat(RefreshTokenService.hash("token")).isEqualTo(hash);
        assertThat(RefreshTokenService.hash("other")).isNotEqualTo(hash);
    }

    @Test
    void constructor_rejectsNonPositiveExpiration() {
        assertThatThrownBy(() -> new RefreshTokenService(refreshTokenRepository, userRepository, 0))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static User user() {
        User user = new User("Asha", "asha@example.com", "hash", Role.REQUESTER);
        user.setId(7L);
        user.setActive(true);
        return user;
    }
}
