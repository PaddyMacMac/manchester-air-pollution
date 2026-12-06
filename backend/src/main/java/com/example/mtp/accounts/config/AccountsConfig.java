package com.example.mtp.accounts.config;

import com.example.mtp.accounts.AdminAccountUseCase;
import com.example.mtp.accounts.application.AdminAccountService;
import com.example.mtp.accounts.application.PasswordHasher;
import com.example.mtp.accounts.application.UserAccountRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Wires the accounts module's framework-free use case to its repository and password hasher. */
@Configuration(proxyBeanMethods = false)
class AccountsConfig {

    @Bean
    AdminAccountUseCase adminAccountUseCase(UserAccountRepository userAccountRepository, PasswordHasher passwordHasher) {
        return new AdminAccountService(userAccountRepository, passwordHasher);
    }
}
