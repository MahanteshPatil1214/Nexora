package com.nexora.config;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.repository.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures the college admin account configured through ADMIN_EMAIL and
 * ADMIN_PASSWORD exists on startup. The environment is the source of truth for
 * the admin login; other accounts are created by the admin in the app.
 */
@Component
public class AdminAccountSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountSeeder.class);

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
        String password = adminPassword == null ? "" : adminPassword.trim();
        if (email.isEmpty() || password.isEmpty()) {
            log.warn("ADMIN_EMAIL / ADMIN_PASSWORD are not configured; skipping college admin account setup");
            return;
        }
        if (password.length() < 8 || password.length() > 72) {
            throw new IllegalStateException("ADMIN_PASSWORD must be between 8 and 72 characters");
        }
        String name = adminName == null || adminName.isBlank() ? "College Admin" : adminName.trim();

        User existing = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (existing == null) {
            User admin = new User(name, email, passwordEncoder.encode(password), Role.ADMIN);
            admin.setActive(true);
            userRepository.save(admin);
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
            changed = true;
        }
        if (changed) {
            userRepository.save(existing);
            log.info("Updated college admin account for {}", email);
        }
    }
}
