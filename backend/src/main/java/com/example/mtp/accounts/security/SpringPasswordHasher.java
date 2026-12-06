package com.example.mtp.accounts.security;

import com.example.mtp.accounts.application.PasswordHasher;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Adapts Spring Security's delegating (bcrypt) encoder to the application's port. */
@Component
@RequiredArgsConstructor
class SpringPasswordHasher implements PasswordHasher {

    private final PasswordEncoder passwordEncoder;

    @Override
    public String hash(CharSequence rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }
}
