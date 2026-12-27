package com.printtogether.security;

import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Env-driven bootstrapper for family operator accounts (e.g., mother and brother).
 * Never hardcodes passwords or logs credentials. Skips cleanly if env vars are unset.
 */
@Component
public class OperatorBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(OperatorBootstrap.class);

    private final Environment environment;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public OperatorBootstrap(
            Environment environment,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.environment = environment;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedOperatorIfConfigured(
                environment.getProperty("OPERATOR_1_NAME"),
                environment.getProperty("OPERATOR_1_MOBILE"),
                environment.getProperty("OPERATOR_1_PASSWORD")
        );
        seedOperatorIfConfigured(
                environment.getProperty("OPERATOR_2_NAME"),
                environment.getProperty("OPERATOR_2_MOBILE"),
                environment.getProperty("OPERATOR_2_PASSWORD")
        );
    }

    private void seedOperatorIfConfigured(String name, String mobile, String password) {
        if (isBlank(mobile) || isBlank(password)) {
            return;
        }
        String normalizedMobile = normalizeIndianMobile(mobile);
        if (userRepository.existsByMobile(normalizedMobile)) {
            return;
        }
        User operator = new User();
        operator.setRole(UserRole.OPERATOR);
        operator.setFullName(isBlank(name) ? "PrintTogether Operator" : name.trim());
        operator.setMobile(normalizedMobile);
        operator.setPasswordHash(passwordEncoder.encode(password));
        operator.setActive(true);
        userRepository.save(operator);
        log.info("Initialized configured operator account.");
    }

    private String normalizeIndianMobile(String raw) {
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "+91" + digits;
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            return "+" + digits;
        }
        return raw.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
