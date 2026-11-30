package com.minisocial.config;

import com.minisocial.entity.User;
import com.minisocial.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Locale;

@Component
@Slf4j
public class AdminAccountInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String fullName;
    private final String username;

    public AdminAccountInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String email,
            @Value("${app.admin.password:}") String password,
            @Value("${app.admin.full-name:Quản trị viên}") String fullName,
            @Value("${app.admin.username:admin}") String username) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.fullName = fullName;
        this.username = username;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!StringUtils.hasText(email) || !StringUtils.hasText(password)) {
            log.info("Bỏ qua tài khoản admin vì ADMIN_EMAIL hoặc ADMIN_PASSWORD đang trống");
            return;
        }
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        String normalizedName = StringUtils.hasText(fullName) ? fullName.trim() : "Quản trị viên";
        User admin = userRepository.findByEmail(normalizedEmail).orElse(null);
        if (admin == null) {
            admin = User.builder()
                    .email(normalizedEmail)
                    .passwordHash(passwordEncoder.encode(password))
                    .fullName(normalizedName)
                    .username(availableUsername(username))
                    .role(User.Role.ADMIN)
                    .isEmailVerified(true)
                    .isActive(true)
                    .build();
            userRepository.save(admin);
            log.info("Đã tạo tài khoản admin {}", normalizedEmail);
            return;
        }
        admin.setRole(User.Role.ADMIN);
        admin.setIsActive(true);
        admin.setIsEmailVerified(true);
        if (!StringUtils.hasText(admin.getFullName())) {
            admin.setFullName(normalizedName);
        }
        if (!passwordEncoder.matches(password, admin.getPasswordHash())) {
            admin.setPasswordHash(passwordEncoder.encode(password));
        }
        userRepository.save(admin);
        log.info("Đã đảm bảo tài khoản {} là admin", normalizedEmail);
    }

    private String availableUsername(String requested) {
        if (!StringUtils.hasText(requested)) {
            return null;
        }
        String normalized = requested.trim();
        if (!userRepository.existsByUsername(normalized)) {
            return normalized;
        }
        log.warn("Username {} đã có người dùng, tài khoản admin được tạo không có username", normalized);
        return null;
    }
}
