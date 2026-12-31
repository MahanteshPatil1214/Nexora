package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class LoginAttemptServiceTest {

    private MutableClock clock;
    private LoginAttemptService service;

    @BeforeEach
    void setUp() {
        clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        // 3 account failures -> 60s lock; 5 IP failures -> 120s lock.
        service = new LoginAttemptService(3, 60_000L, 5, 120_000L, clock);
    }

    @Test
    void locksAccountAfterThresholdAndUnlocksAfterLockDuration() {
        String email = "student@example.com";
        service.recordFailure(email, "203.0.113.1");
        service.recordFailure(email, "203.0.113.1");
        assertThat(service.retryAfterSeconds(email, "203.0.113.1")).isZero();

        service.recordFailure(email, "203.0.113.1");

        assertThat(service.retryAfterSeconds(email, "203.0.113.1")).isEqualTo(60);
        // The account lock also applies from another IP address.
        assertThat(service.retryAfterSeconds(email, "203.0.113.2")).isEqualTo(60);

        clock.advance(Duration.ofSeconds(61));
        assertThat(service.retryAfterSeconds(email, "203.0.113.2")).isZero();
    }

    @Test
    void failedAttemptsOutsideWindowDoNotAccumulate() {
        String email = "student@example.com";
        service.recordFailure(email, "203.0.113.1");
        service.recordFailure(email, "203.0.113.1");
        clock.advance(Duration.ofSeconds(61));

        service.recordFailure(email, "203.0.113.1");

        assertThat(service.retryAfterSeconds(email, "203.0.113.1")).isZero();
    }

    @Test
    void successfulLoginClearsAccountFailures() {
        String email = "student@example.com";
        service.recordFailure(email, "203.0.113.1");
        service.recordFailure(email, "203.0.113.1");

        service.recordSuccess(email);
        service.recordFailure(email, "203.0.113.1");

        assertThat(service.retryAfterSeconds(email, "203.0.113.1")).isZero();
    }

    @Test
    void locksIpAcrossDifferentAccountNames() {
        String ip = "203.0.113.50";
        for (int i = 0; i < 5; i++) {
            service.recordFailure("user" + i + "@example.com", ip);
        }

        assertThat(service.retryAfterSeconds("someone-else@example.com", ip)).isEqualTo(120);
        assertThat(service.retryAfterSeconds("someone-else@example.com", "203.0.113.51")).isZero();

        clock.advance(Duration.ofSeconds(121));
        assertThat(service.retryAfterSeconds("someone-else@example.com", ip)).isZero();
    }

    @Test
    void normalizesEmailAndTreatsMissingIpAsUnknown() {
        service.recordFailure(" Student@Example.com ", null);
        service.recordFailure("student@example.com", "");
        service.recordFailure("STUDENT@EXAMPLE.COM", "unknown");

        assertThat(service.retryAfterSeconds("student@example.com", null)).isEqualTo(60);
    }

    @Test
    void rejectsNonPositiveConfiguration() {
        assertThatThrownBy(() -> new LoginAttemptService(0, 60_000L, 5, 60_000L, clock))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new LoginAttemptService(5, 0L, 5, 60_000L, clock))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new LoginAttemptService(5, 60_000L, 0, 60_000L, clock))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new LoginAttemptService(5, 60_000L, 5, 0L, clock))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
