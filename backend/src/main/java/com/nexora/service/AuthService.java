package com.nexora.service;

import com.nexora.dto.AuthResponse;
import com.nexora.dto.ChangePasswordRequest;
import com.nexora.dto.LoginRequest;
import com.nexora.dto.RegisterRequest;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ConflictException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.exception.RoleMismatchException;
import com.nexora.exception.TooManyRequestsException;
import com.nexora.repository.UserRepository;
import com.nexora.security.ClientRequestInfo;
import com.nexora.security.JwtService;
import java.util.Locale;
import java.util.Optional;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    // Matched against when the email is unknown so response timing does not
    // reveal whether an account exists. Generated once per JVM.
    private static final String DUMMY_PASSWORD_HASH =
            new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder()
                    .encode("nexora-timing-placeholder");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       LoginAttemptService loginAttemptService,
                       RefreshTokenService refreshTokenService,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptService = loginAttemptService;
        this.refreshTokenService = refreshTokenService;
        this.auditService = auditService;
    }

    /**
     * Registers a new account. New sign-ups are always REQUESTER; only an
     * admin can change a role afterwards.
     */
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with email '" + email + "' already exists");
        }
        User user = new User(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                Role.REQUESTER
        );
        user.setActive(true);
        User saved = userRepository.save(user);
        auditService.record(saved.getId(), email, AuditActions.USER_REGISTERED, "USER", saved.getId(),
                "Student account registered");
        return UserResponse.from(saved);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        return login(request, ClientRequestInfo.ipAddress(), ClientRequestInfo.userAgent());
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String ipAddress, String userAgent) {
        String email = normalizeEmail(request.email());
        long retryAfter = loginAttemptService.retryAfterSeconds(email, ipAddress);
        if (retryAfter > 0) {
            auditService.recordIndependent(null, email, AuditActions.LOGIN_BLOCKED, "USER", null,
                    "Sign-in attempt while account or IP is temporarily locked", null);
            throw new TooManyRequestsException(lockoutMessage(retryAfter), retryAfter);
        }

        Optional<User> found = userRepository.findByEmailIgnoreCase(email);
        User user = found.orElse(null);
        boolean passwordMatches = user != null
                ? passwordEncoder.matches(request.password(), user.getPasswordHash())
                : passwordEncoder.matches(request.password(), DUMMY_PASSWORD_HASH);
        if (user == null || !passwordMatches || !Boolean.TRUE.equals(user.getActive())) {
            loginAttemptService.recordFailure(email, ipAddress);
            long lockedFor = loginAttemptService.retryAfterSeconds(email, ipAddress);
            String detail = lockedFor > 0
                    ? "Invalid credentials; failure threshold reached, temporarily locked"
                    : "Invalid credentials";
            auditService.recordIndependent(user == null ? null : user.getId(), email,
                    AuditActions.LOGIN_FAILED, "USER", user == null ? null : user.getId(),
                    "Failed sign-in attempt", detail);
            throw new BadCredentialsException("Invalid email or password");
        }
        if (request.role() != null && user.getRole() != request.role()) {
            auditService.recordIndependent(user.getId(), user.getEmail(), AuditActions.LOGIN_ROLE_MISMATCH,
                    "USER", user.getId(), "Signed in through the wrong role portal", null);
            throw new RoleMismatchException(roleMismatchMessage(user.getRole(), request.role()));
        }

        loginAttemptService.recordSuccess(email);
        RefreshTokenService.IssuedRefreshToken refreshToken =
                refreshTokenService.issue(user, ipAddress, userAgent);
        String token = jwtService.generateToken(user);
        auditService.record(user.getId(), user.getEmail(), AuditActions.LOGIN_SUCCESS,
                "USER", user.getId(), "Signed in as " + user.getRole());
        return AuthResponse.of(token, jwtService.getExpirationSeconds(),
                refreshToken.token(), refreshToken.expiresInSeconds(), UserResponse.from(user));
    }

    /**
     * Rotates a refresh token and returns a fresh access token plus a new
     * refresh token. Invalid, expired, revoked or reused tokens are rejected.
     */
    // Revoking a reused/expired token must commit even though the request is
    // rejected, so InvalidRefreshTokenException does not roll back this tx.
    @Transactional(noRollbackFor = com.nexora.exception.InvalidRefreshTokenException.class)
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshTokenService.RotatedToken rotated = refreshTokenService.rotate(
                rawRefreshToken, ClientRequestInfo.ipAddress(), ClientRequestInfo.userAgent());
        User user = rotated.user();
        String token = jwtService.generateToken(user);
        auditService.record(user.getId(), user.getEmail(), AuditActions.TOKEN_REFRESHED,
                "USER", user.getId(), "Access token refreshed");
        return AuthResponse.of(token, jwtService.getExpirationSeconds(),
                rotated.refreshToken(), rotated.refreshExpiresInSeconds(), UserResponse.from(user));
    }

    /**
     * Revokes the supplied refresh token. Idempotent so clients can always
     * clear their local session even if the token already expired.
     */
    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken).ifPresent(user ->
                auditService.record(user.getId(), user.getEmail(), AuditActions.LOGOUT,
                        "USER", user.getId(), "Signed out"));
    }

    /**
     * Revokes every session for the user: increments token_version so all
     * existing access tokens fail validation and revokes all refresh tokens.
     */
    @Transactional
    public void logoutAll(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.incrementTokenVersion();
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(userId);
        auditService.record(user.getId(), user.getEmail(), AuditActions.LOGOUT_ALL,
                "USER", user.getId(), "Signed out of all devices");
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return UserResponse.from(user);
    }

    /**
     * A signed-in user changes their own password after proving they know
     * the current one. A wrong current password is a 400 (not 401) so the
     * frontend does not treat it as an expired session. On success every
     * existing access and refresh token is invalidated.
     */
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from your current password");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.incrementTokenVersion();
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(userId);
        auditService.record(user.getId(), user.getEmail(), AuditActions.PASSWORD_CHANGED,
                "USER", user.getId(), "Changed own password; all sessions signed out");
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String roleLabel(Role role) {
        return switch (role) {
            case REQUESTER -> "Student";
            case TECHNICIAN -> "Technician";
            case ADMIN -> "College Admin";
        };
    }

    private static String roleMismatchMessage(Role actual, Role requested) {
        return "This account is registered as " + roleLabel(actual)
                + ", not " + roleLabel(requested) + ". Use the " + roleLabel(actual)
                + " login instead.";
    }

    private static String lockoutMessage(long retryAfterSeconds) {
        long minutes = Math.max(1, (retryAfterSeconds + 59) / 60);
        return "Too many failed sign-in attempts. Please try again in " + minutes + " minute"
                + (minutes == 1 ? "." : "s.");
    }
}
