package com.example.mtp.accounts;


/** Make sure an administrator exists so someone can log in to a fresh installation. */
public interface AdminAccountUseCase {

    AdminProvisioning ensureAdmin(AdminAccountRequest request);
}
