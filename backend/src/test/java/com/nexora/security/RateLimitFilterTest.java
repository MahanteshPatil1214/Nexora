package com.nexora.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.nexora.service.RateLimitService;
import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitFilterTest {

    @Test
    void blocksLoginAfterLimitWith429AndRetryAfter() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(2), true);

        assertThat(perform(filter, post("/api/auth/login", "203.0.113.9")).status).isEqualTo(200);
        assertThat(perform(filter, post("/api/auth/login", "203.0.113.9")).status).isEqualTo(200);

        Result blocked = perform(filter, post("/api/auth/login", "203.0.113.9"));
        assertThat(blocked.status).isEqualTo(429);
        assertThat(blocked.retryAfter).isNotBlank();
        assertThat(blocked.body).contains("Too many authentication requests");
        assertThat(blocked.chainCalled).isFalse();
    }

    @Test
    void differentIpsAndNonAuthRequestsAreNotAffected() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(1), true);

        assertThat(perform(filter, post("/api/auth/login", "203.0.113.9")).status).isEqualTo(200);

        // Another IP still has its own budget.
        assertThat(perform(filter, post("/api/auth/login", "203.0.113.10")).status).isEqualTo(200);
        // GET requests and non-auth endpoints bypass the limiter.
        MockHttpServletRequest getMe = new MockHttpServletRequest("GET", "/api/auth/me");
        getMe.setRemoteAddr("203.0.113.9");
        assertThat(perform(filter, getMe).status).isEqualTo(200);
        assertThat(perform(filter, post("/api/requests", "203.0.113.9")).status).isEqualTo(200);
    }

    @Test
    void demoLoginSharesAuthRateLimitBudget() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(1), true);

        assertThat(perform(filter, post("/api/demo/login", "203.0.113.20")).status).isEqualTo(200);
        Result blocked = perform(filter, post("/api/demo/login", "203.0.113.20"));
        assertThat(blocked.status).isEqualTo(429);
        assertThat(blocked.chainCalled).isFalse();
    }

    @Test
    void disabledFilterAlwaysPassesThrough() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(1), false);

        assertThat(perform(filter, post("/api/auth/login", "203.0.113.9")).status).isEqualTo(200);
        assertThat(perform(filter, post("/api/auth/register", "203.0.113.9")).status).isEqualTo(200);
    }

    private static MockHttpServletRequest post(String path, String ip) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.setRemoteAddr(ip);
        return request;
    }

    private static Result perform(RateLimitFilter filter, MockHttpServletRequest request) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        FilterChain chain = (req, res) -> chainCalled.set(true);
        filter.doFilter(request, response, chain);
        return new Result(response.getStatus(), response.getHeader("Retry-After"),
                response.getContentAsString(), chainCalled.get());
    }

    private record Result(int status, String retryAfter, String body, boolean chainCalled) {
    }
}
