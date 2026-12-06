package com.example.mtp.accounts.application;

import com.example.mtp.accounts.AdminAccountRequest;
import com.example.mtp.accounts.AdminAccountUseCase;
import com.example.mtp.accounts.AdminProvisioning;
import com.example.mtp.accounts.Role;
import com.example.mtp.accounts.UserAccount;
import lombok.RequiredArgsConstructor;

/** Creates the administrator once; never changes an existing account's password. */
@RequiredArgsConstructor
public final class AdminAccountService implements AdminAccountUseCase {

    private final UserAccountRepository accounts;
    private final PasswordHasher passwordHasher;

    @Override
    public AdminProvisioning ensureAdmin(AdminAccountRequest request) {
        if (accounts.findByUsername(request.username()).isPresent()) {
            return new AdminProvisioning.AlreadyPresent(request.username());
        }
        accounts.create(new UserAccount(
                request.username(),
                passwordHasher.hash(request.rawPassword()),
                request.displayName(),
                Role.ADMIN,
                true));
        return new AdminProvisioning.Created(request.username());
    }
}
