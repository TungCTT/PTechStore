package com.ptechstore.backend_service.configuration;

import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.RoleRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class ApplicationInitConfig {

    private static final String ADMIN_EMAIL = "admin@ptechstore.com";
    private static final String ADMIN_PASSWORD = "admin12345";

    private final PasswordEncoder passwordEncoder;

    @Bean
    ApplicationRunner applicationRunner(UserRepository userRepository, RoleRepository roleRepository) {
        return args -> {
            findOrCreateRole(roleRepository, PredefinedRole.USER_ROLE);
            Role adminRole = findOrCreateRole(roleRepository, PredefinedRole.ADMIN_ROLE);

            if (!userRepository.existsByEmail(ADMIN_EMAIL)) {
                User admin = new User();
                admin.setFullName("Administrator");
                admin.setEmail(ADMIN_EMAIL);
                admin.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));

                var roles = new HashSet<Role>();
                roles.add(adminRole);
                admin.setRoles(roles);

                userRepository.save(admin);
                log.info("Admin user created: {} / {} - please change the password", ADMIN_EMAIL, ADMIN_PASSWORD);
            }
        };
    }

    private Role findOrCreateRole(RoleRepository roleRepository, String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.save(role);
        });
    }
}
