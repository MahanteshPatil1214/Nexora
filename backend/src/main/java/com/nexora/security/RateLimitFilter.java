package com.nexora.security;

import com.nexora.service.RateLimitService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Applies a per-IP request budget to the unauthenticated auth endpoints
 * (login, register, refresh) and returns a JSON 429 with Retry-After when it
 * is exceeded. Endpoint-specific lockouts are handled by
 * {@link com.nexora.service.LoginAttemptService}.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimitService rateLimitService;
    private final boolean enabled;

    public RateLimitFilter(RateLimitService rateLimitService,
                           @Value("${nexora.security.rate-limit.enabled:true}") boolean enabled) {
        this.rateLimitService = rateLimitService;
        this.enabled = enabled;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!enabled || !"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        return !("/api/auth/login".equals(path)
                || "/api/auth/register".equals(path)
                || "/api/auth/refresh".equals(path)
                || "/api/demo/login".equals(path));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String clientIp = ClientRequestInfo.ipAddress(request);
        RateLimitService.Decision decision = rateLimitService.tryAcquire(
                "auth:" + (clientIp == null ? "unknown" : clientIp));
        if (!decision.allowed()) {
            response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(decision.retryAfterSeconds()));
            RestAuthenticationEntryPoint.writeError(response, HttpStatus.TOO_MANY_REQUESTS.value(),
                    "Too Many Requests", "Too many authentication requests. Please try again later.");
            return;
        }
        filterChain.doFilter(request, response);
    }
}
