package com.nexora.service;

import com.nexora.config.DemoAccounts;
import com.nexora.dto.AuthResponse;
import com.nexora.dto.DemoAccountResponse;
import com.nexora.dto.DemoInfoResponse;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.UserRepository;
import com.nexora.security.ClientRequestInfo;
import com.nexora.security.JwtService;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Exposes the demo mode status and issues sessions for the seeded demo
 * accounts when demo mode is enabled. The endpoints are inert when demo mode is
 * off, so production deployments never expose one-click access.
 */
@Service
public class DemoAccountService {

    private static final List<Role> DEMO_ROLES = List.of(Role.REQUESTER, Role.TECHNICIAN, Role.ADMIN);

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;
    private final boolean demoEnabled;

    public DemoAccountService(UserRepository userRepository,
                              JwtService jwtService,
                              RefreshTokenService refreshTokenService,
                              AuditService auditService,
                              @Value("${nexora.demo-data.enabled:false}") boolean demoEnabled) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.auditService = auditService;
        this.demoEnabled = demoEnabled;
    }

    public DemoInfoResponse info() {
        if (!demoEnabled) {
            return DemoInfoResponse.disabled();
        }
        List<DemoAccountResponse> accounts = DEMO_ROLES.stream()
                .map(role -> new DemoAccountResponse(
                        role,
                        DemoAccounts.labelFor(role),
                        DemoAccounts.nameFor(role),
                        DemoAccounts.emailFor(role),
                        DemoAccounts.portalFor(role)))
                .toList();
        return new DemoInfoResponse(true, accounts);
    }

    @Transactional
    public AuthResponse login(Role role) {
        if (!demoEnabled) {
            throw new ResourceNotFoundException("Demo mode is not enabled");
        }
        if (role == null) {
            throw new BadRequestException("Role is required");
        }
        // Requiring the demo admin account confirms DemoDataSeeder seeded this
        // database, so a self-registered lookalike email cannot be used here.
        boolean seeded = userRepository.findByEmailIgnoreCase(DemoAccounts.ADMIN_EMAIL)
                .filter(admin -> admin.getRole() == Role.ADMIN && Boolean.TRUE.equals(admin.getActive()))
                .isPresent();
        if (!seeded) {
            throw notAvailable();
        }
        User user = userRepository.findByEmailIgnoreCase(DemoAccounts.emailFor(role))
                .filter(candidate -> candidate.getRole() == role && Boolean.TRUE.equals(candidate.getActive()))
                .orElseThrow(DemoAccountService::notAvailable);

        RefreshTokenService.IssuedRefreshToken refreshToken =
                refreshTokenService.issue(user, ClientRequestInfo.ipAddress(), ClientRequestInfo.userAgent());
        String token = jwtService.generateToken(user);
        auditService.record(user.getId(), user.getEmail(), AuditActions.LOGIN_SUCCESS,
                "USER", user.getId(), "Signed in via demo mode as " + role.name());
        return AuthResponse.of(token, jwtService.getExpirationSeconds(),
                refreshToken.token(), refreshToken.expiresInSeconds(), UserResponse.from(user));
    }

    private static ResourceNotFoundException notAvailable() {
        return new ResourceNotFoundException(
                "Demo account is not available. Start Nexora with DEMO_DATA_ENABLED=true on an empty "
                        + "database to seed demo data.");
    }
}
