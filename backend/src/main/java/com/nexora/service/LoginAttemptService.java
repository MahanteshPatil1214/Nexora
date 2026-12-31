package com.nexora.service;

import java.time.Clock;
import java.time.Duration;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * In-memory brute-force protection for sign-in. Failed attempts are tracked
 * per account email and per client IP; after the configured threshold the
 * account (or IP) is temporarily locked and logins are rejected with 429.
 *
 * <p>State is per backend instance. That is sufficient for the single-instance
 * deployment shipped with this project; a horizontally scaled deployment
 * should move this state to a shared store such as Redis.</p>
 */
@Service
public class LoginAttemptService {

    private final int maxAccountFailures;
    private final long accountLockMillis;
    private final int maxIpFailures;
    private final long ipWindowMillis;
    private final Clock clock;
    private final Map<String, Attempt> accounts = new HashMap<>();
    private final Map<String, Attempt> ips = new HashMap<>();

    @Autowired
    public LoginAttemptService(
            @Value("${nexora.security.login.max-failures:5}") int maxAccountFailures,
            @Value("${nexora.security.login.lockout-minutes:15}") long lockoutMinutes,
            @Value("${nexora.security.login.ip-max-failures:20}") int maxIpFailures,
            @Value("${nexora.security.login.ip-window-minutes:15}") long ipWindowMinutes) {
        this(maxAccountFailures, Duration.ofMinutes(lockoutMinutes).toMillis(),
                maxIpFailures, Duration.ofMinutes(ipWindowMinutes).toMillis(), Clock.systemUTC());
    }

    LoginAttemptService(int maxAccountFailures, long accountLockMillis,
                        int maxIpFailures, long ipWindowMillis, Clock clock) {
        if (maxAccountFailures <= 0 || accountLockMillis <= 0 || maxIpFailures <= 0 || ipWindowMillis <= 0) {
            throw new IllegalArgumentException("Login attempt thresholds must be positive");
        }
        this.maxAccountFailures = maxAccountFailures;
        this.accountLockMillis = accountLockMillis;
        this.maxIpFailures = maxIpFailures;
        this.ipWindowMillis = ipWindowMillis;
        this.clock = clock;
    }

    /**
     * Returns how many seconds the caller must wait before trying again, or 0
     * when the account and IP are not locked.
     */
    public synchronized long retryAfterSeconds(String email, String ipAddress) {
        long now = clock.millis();
        long accountRetry = remainingLockSeconds(accounts.get(accountKey(email)), now);
        long ipRetry = remainingLockSeconds(ips.get(ipKey(ipAddress)), now);
        return Math.max(accountRetry, ipRetry);
    }

    public synchronized void recordFailure(String email, String ipAddress) {
        long now = clock.millis();
        accounts.compute(accountKey(email), (key, existing) ->
                registerFailure(existing, now, accountLockMillis, maxAccountFailures));
        ips.compute(ipKey(ipAddress), (key, existing) ->
                registerFailure(existing, now, ipWindowMillis, maxIpFailures));
        cleanup(now);
    }

    public synchronized void recordSuccess(String email) {
        accounts.remove(accountKey(email));
    }

    public synchronized void clear() {
        accounts.clear();
        ips.clear();
    }

    private static Attempt registerFailure(Attempt existing, long now, long windowMillis, int maxFailures) {
        if (existing != null && existing.lockedUntil() > now) {
            return existing;
        }
        boolean withinWindow = existing != null
                && existing.lockedUntil() <= now
                && now - existing.windowStart() <= windowMillis;
        long windowStart = withinWindow ? existing.windowStart() : now;
        int count = withinWindow ? existing.count() + 1 : 1;
        long lockedUntil = count >= maxFailures ? now + windowMillis : 0L;
        return new Attempt(windowStart, count, lockedUntil, now);
    }

    private static long remainingLockSeconds(Attempt attempt, long now) {
        if (attempt == null || attempt.lockedUntil() <= now) {
            return 0L;
        }
        return Math.max(1L, (attempt.lockedUntil() - now + 999) / 1000);
    }

    private void cleanup(long now) {
        if (accounts.size() + ips.size() < 1_000) {
            return;
        }
        removeStale(accounts, now, accountLockMillis);
        removeStale(ips, now, ipWindowMillis);
    }

    private static void removeStale(Map<String, Attempt> map, long now, long windowMillis) {
        Iterator<Map.Entry<String, Attempt>> iterator = map.entrySet().iterator();
        while (iterator.hasNext()) {
            Attempt attempt = iterator.next().getValue();
            if (attempt.lockedUntil() <= now && now - attempt.lastAttempt() > windowMillis) {
                iterator.remove();
            }
        }
    }

    private static String accountKey(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String ipKey(String ipAddress) {
        return ipAddress == null || ipAddress.isBlank() ? "unknown" : ipAddress.trim();
    }

    private record Attempt(long windowStart, int count, long lockedUntil, long lastAttempt) {
    }
}
