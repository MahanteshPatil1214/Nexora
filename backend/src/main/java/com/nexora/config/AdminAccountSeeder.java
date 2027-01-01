package com.nexora.config;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.repository.UserRepository;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures the college admin account configured through ADMIN_EMAIL and
 * ADMIN_PASSWORD exists on startup. The environment is the source of truth for
 * the admin login; other accounts are created by the admin in the app.
 */
@Component
@Order(1)
public class AdminAccountSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountSeeder.class);
    private static final SecureRandom PASSWORD_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;

    public AdminAccountSeeder(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${nexora.admin.email:}") String adminEmail,
            @Value("${nexora.admin.password:}") String adminPassword,
            @Value("${nexora.admin.name:College Admin}") String adminName) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = adminEmail == null ? "" : adminEmail.trim().toLowerCase(Locale.ROOT);
        if (email.isEmpty()) {
            log.warn("ADMIN_EMAIL is not configured; skipping college admin account setup");
            return;
        }
        String name = adminName == null || adminName.isBlank() ? "College Admin" : adminName.trim();
        String password = adminPassword == null ? "" : adminPassword.trim();
        if (!password.isEmpty() && (password.length() < 8 || password.length() > 72)) {
            throw new IllegalStateException("ADMIN_PASSWORD must be between 8 and 72 characters");
        }
        User existing = userRepository.findByEmailIgnoreCase(email).orElse(null);

        if (password.isEmpty()) {
            if (existing == null) {
                String generated = generatePassword();
                createAdmin(name, email, generated);
                log.warn("ADMIN_PASSWORD is not configured. Created college admin account for {} "
                        + "with this generated password: {}", email, generated);
                log.warn("Set ADMIN_PASSWORD in .env to choose your own admin password.");
                return;
            }
            log.warn("ADMIN_PASSWORD is not configured; leaving existing account {} unchanged", email);
            return;
        }
        if (existing == null) {
            createAdmin(name, email, password);
            log.info("Created college admin account for {}", email);
            return;
        }

        boolean changed = false;
        if (existing.getRole() != Role.ADMIN) {
            existing.setRole(Role.ADMIN);
            changed = true;
        }
        if (!Boolean.TRUE.equals(existing.getActive())) {
            existing.setActive(true);
            changed = true;
        }
        if (existing.getPasswordHash() == null || !passwordEncoder.matches(password, existing.getPasswordHash())) {
            existing.setPasswordHash(passwordEncoder.encode(password));
            existing.incrementTokenVersion();
            changed = true;
        }
        if (changed) {
            userRepository.save(existing);
            log.info("Updated college admin account for {}", email);
        }
    }

    private void createAdmin(String name, String email, String password) {
        User admin = new User(name, email, passwordEncoder.encode(password), Role.ADMIN);
        admin.setActive(true);
        userRepository.save(admin);
    }

    private static String generatePassword() {
        byte[] bytes = new byte[18];
        PASSWORD_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
