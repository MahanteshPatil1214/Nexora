package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AdminAccountSeederTest {

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void createsConfiguredAdminWhenMissing() {
        when(userRepository.findByEmailIgnoreCase("admin@college.edu")).thenReturn(Optional.empty());
        AdminAccountSeeder seeder = seeder(" Admin@College.edu ", "test-admin-pass", "Dean Office");

        seeder.run(null);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getName()).isEqualTo("Dean Office");
        assertThat(saved.getEmail()).isEqualTo("admin@college.edu");
        assertThat(saved.getRole()).isEqualTo(Role.ADMIN);
        assertThat(saved.getActive()).isTrue();
        assertThat(saved.getPasswordHash()).isNotEqualTo("test-admin-pass");
        assertThat(passwordEncoder.matches("test-admin-pass", saved.getPasswordHash())).isTrue();
    }

    @Test
    void skipsWhenCredentialsAreNotConfigured() {
        AdminAccountSeeder seeder = seeder("", "", "College Admin");

        seeder.run(null);

        verifyNoInteractions(userRepository);
    }

    @Test
    void createsAdminWithGeneratedPasswordWhenPasswordIsNotConfigured() {
        when(userRepository.findByEmailIgnoreCase("admin@college.edu")).thenReturn(Optional.empty());
        AdminAccountSeeder seeder = seeder("admin@college.edu", "", "College Admin");

        seeder.run(null);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getRole()).isEqualTo(Role.ADMIN);
        assertThat(saved.getActive()).isTrue();
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(saved.getPasswordHash()).isNotEqualTo("");
    }

    @Test
    void leavesExistingAccountUntouchedWhenPasswordIsNotConfigured() {
        User existing = new User("College Admin", "admin@college.edu",
                passwordEncoder.encode("test-existing-pass"), Role.ADMIN);
        existing.setId(1L);
        existing.setActive(true);
        when(userRepository.findByEmailIgnoreCase("admin@college.edu")).thenReturn(Optional.of(existing));
        AdminAccountSeeder seeder = seeder("admin@college.edu", "", "College Admin");

        seeder.run(null);

        verify(userRepository, never()).save(any(User.class));
        assertThat(passwordEncoder.matches("test-existing-pass", existing.getPasswordHash())).isTrue();
    }

    @Test
    void rejectsShortPassword() {
        AdminAccountSeeder seeder = seeder("admin@college.edu", "short", "College Admin");

        assertThatThrownBy(() -> seeder.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD");

        verifyNoInteractions(userRepository);
    }

    @Test
    void leavesExistingAdminUntouchedWhenItAlreadyMatches() {
        User existing = new User("College Admin", "admin@college.edu",
                passwordEncoder.encode("test-admin-pass"), Role.ADMIN);
        existing.setId(1L);
        existing.setActive(true);
        when(userRepository.findByEmailIgnoreCase("admin@college.edu")).thenReturn(Optional.of(existing));
        AdminAccountSeeder seeder = seeder("admin@college.edu", "test-admin-pass", "College Admin");

        seeder.run(null);

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void promotesAndUpdatesPasswordFromEnvironment() {
        User existing = new User("Someone", "admin@college.edu",
                passwordEncoder.encode("test-old-pass"), Role.REQUESTER);
        existing.setId(2L);
        existing.setActive(false);
        when(userRepository.findByEmailIgnoreCase("admin@college.edu")).thenReturn(Optional.of(existing));
        AdminAccountSeeder seeder = seeder("admin@college.edu", "test-new-admin-pass", "College Admin");

        seeder.run(null);

        verify(userRepository).save(existing);
        assertThat(existing.getRole()).isEqualTo(Role.ADMIN);
        assertThat(existing.getActive()).isTrue();
        assertThat(passwordEncoder.matches("test-new-admin-pass", existing.getPasswordHash())).isTrue();
    }

    private AdminAccountSeeder seeder(String email, String password, String name) {
        return new AdminAccountSeeder(userRepository, passwordEncoder, email, password, name);
    }
}
