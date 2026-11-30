package com.minisocial.config;

import com.minisocial.entity.User;
import com.minisocial.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAccountInitializerTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @Test
    void skipsWhenEmailOrPasswordIsBlank() {
        AdminAccountInitializer initializer = initializer("  ", "secret");

        initializer.run(new DefaultApplicationArguments());

        verify(userRepository, never()).save(any());
    }

    @Test
    void createsOneVerifiedAdmin() {
        when(userRepository.findByEmail("admin.api@example.com")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername("adminapi")).thenReturn(false);
        when(passwordEncoder.encode("Demo@12345")).thenReturn("hashed");
        AdminAccountInitializer initializer = initializer(" Admin.API@example.com ", "Demo@12345");

        initializer.run(new DefaultApplicationArguments());

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertEquals("admin.api@example.com", saved.getValue().getEmail());
        assertEquals("hashed", saved.getValue().getPasswordHash());
        assertEquals(User.Role.ADMIN, saved.getValue().getRole());
        assertEquals(Boolean.TRUE, saved.getValue().getIsEmailVerified());
        assertEquals(Boolean.TRUE, saved.getValue().getIsActive());
        assertEquals("adminapi", saved.getValue().getUsername());
    }

    @Test
    void leavesUsernameEmptyWhenItIsAlreadyTaken() {
        when(userRepository.findByEmail("admin.api@example.com")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername("adminapi")).thenReturn(true);
        when(passwordEncoder.encode("Demo@12345")).thenReturn("hashed");
        AdminAccountInitializer initializer = initializer("admin.api@example.com", "Demo@12345");

        initializer.run(new DefaultApplicationArguments());

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertNull(saved.getValue().getUsername());
    }

    @Test
    void updatesRoleAndPasswordOfTheExistingAccount() {
        User existing = User.builder()
                .email("admin.api@example.com")
                .passwordHash("old-hash")
                .fullName("Quản trị viên")
                .username("adminapi")
                .role(User.Role.USER)
                .isEmailVerified(false)
                .isActive(false)
                .build();
        when(userRepository.findByEmail("admin.api@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("Demo@12345", "old-hash")).thenReturn(false);
        when(passwordEncoder.encode("Demo@12345")).thenReturn("new-hash");
        AdminAccountInitializer initializer = initializer("admin.api@example.com", "Demo@12345");

        initializer.run(new DefaultApplicationArguments());

        assertEquals(User.Role.ADMIN, existing.getRole());
        assertEquals(Boolean.TRUE, existing.getIsEmailVerified());
        assertEquals(Boolean.TRUE, existing.getIsActive());
        assertEquals("new-hash", existing.getPasswordHash());
        verify(userRepository).save(existing);
    }

    private AdminAccountInitializer initializer(String email, String password) {
        return new AdminAccountInitializer(
                userRepository, passwordEncoder, email, password, "Quản trị viên", "adminapi");
    }
}
