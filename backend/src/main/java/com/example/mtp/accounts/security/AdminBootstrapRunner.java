package com.example.mtp.accounts.security;

import com.example.mtp.accounts.AdminAccountRequest;
import com.example.mtp.accounts.AdminAccountUseCase;
import com.example.mtp.accounts.AdminProvisioning;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;

/** Creates the administrator on first start so a fresh installation can be logged in to. */
@Slf4j
@Component
@RequiredArgsConstructor
class AdminBootstrapRunner implements ApplicationRunner {

    private static final int GENERATED_PASSWORD_BYTES = 18;

    private final BootstrapAdminProperties properties;
    private final AdminAccountUseCase adminAccounts;

    @Override
    public void run(ApplicationArguments args) {
        if (!properties.enabled()) {
            return;
        }
        var generated = !properties.hasPassword();
        var password = generated ? generatePassword() : properties.password();
        var request = new AdminAccountRequest(properties.username(), properties.displayName(), password);

        switch (adminAccounts.ensureAdmin(request)) {
            case AdminProvisioning.Created(var username) when generated -> log.warn(
                    "Created administrator '{}' with generated password '{}'. Set MTP_ADMIN_PASSWORD to choose one.",
                    username, password);
            case AdminProvisioning.Created(var username) -> log.info("Created administrator '{}'.", username);
            case AdminProvisioning.AlreadyPresent(var username) ->
                    log.debug("Administrator '{}' already exists; its password is unchanged.", username);
        }
    }

    private static String generatePassword() {
        var bytes = new byte[GENERATED_PASSWORD_BYTES];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
