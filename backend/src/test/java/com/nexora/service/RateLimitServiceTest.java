package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class RateLimitServiceTest {

    private MutableClock clock;
    private RateLimitService service;

    @BeforeEach
    void setUp() {
        clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        service = new RateLimitService(2, clock);
    }

    @Test
    void allowsUpToLimitWithinWindowThenReturnsRetryAfter() {
        assertThat(service.tryAcquire("ip:1").allowed()).isTrue();
        assertThat(service.tryAcquire("ip:1").allowed()).isTrue();

        RateLimitService.Decision blocked = service.tryAcquire("ip:1");
        assertThat(blocked.allowed()).isFalse();
        assertThat(blocked.retryAfterSeconds()).isEqualTo(60);

        clock.advance(Duration.ofSeconds(30));
        RateLimitService.Decision stillBlocked = service.tryAcquire("ip:1");
        assertThat(stillBlocked.allowed()).isFalse();
        assertThat(stillBlocked.retryAfterSeconds()).isEqualTo(30);
    }

    @Test
    void resetsBudgetInNextWindow() {
        service.tryAcquire("ip:1");
        service.tryAcquire("ip:1");
        assertThat(service.tryAcquire("ip:1").allowed()).isFalse();

        clock.advance(Duration.ofSeconds(61));

        assertThat(service.tryAcquire("ip:1").allowed()).isTrue();
    }

    @Test
    void separateKeysHaveSeparateBudgets() {
        service.tryAcquire("ip:1");
        service.tryAcquire("ip:1");

        assertThat(service.tryAcquire("ip:2").allowed()).isTrue();
    }

    @Test
    void rejectsNonPositiveLimit() {
        assertThatThrownBy(() -> new RateLimitService(0, clock))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
