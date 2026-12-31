package com.nexora.service;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Small fixed-window request limiter used to slow down credential stuffing
 * and registration abuse. State is in-memory per instance, which matches the
 * single-instance deployment shipped here.
 */
@Service
public class RateLimitService {

    private static final long WINDOW_MILLIS = 60_000L;

    private final int maxRequestsPerMinute;
    private final Clock clock;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Autowired
    public RateLimitService(@Value("${nexora.security.rate-limit.auth-requests-per-minute:30}") int maxRequestsPerMinute) {
        this(maxRequestsPerMinute, Clock.systemUTC());
    }

    RateLimitService(int maxRequestsPerMinute, Clock clock) {
        if (maxRequestsPerMinute <= 0) {
            throw new IllegalArgumentException("nexora.security.rate-limit.auth-requests-per-minute must be positive");
        }
        this.maxRequestsPerMinute = maxRequestsPerMinute;
        this.clock = clock;
    }

    public Decision tryAcquire(String key) {
        long now = clock.millis();
        Window window = windows.compute(key, (ignored, existing) -> {
            if (existing == null || now - existing.startMillis() >= WINDOW_MILLIS) {
                return new Window(now, 1);
            }
            return new Window(existing.startMillis(), existing.count() + 1);
        });
        if (window.count() <= maxRequestsPerMinute) {
            return new Decision(true, 0L);
        }
        long retryAfterSeconds = Math.max(1L,
                (window.startMillis() + WINDOW_MILLIS - now + 999) / 1000);
        return new Decision(false, retryAfterSeconds);
    }

    public void clear() {
        windows.clear();
    }

    private record Window(long startMillis, int count) {
    }

    public record Decision(boolean allowed, long retryAfterSeconds) {
    }
}
