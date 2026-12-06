/**
 * Accounts and security: user accounts, the bootstrap administrator, sign-in, JWT issuing and the
 * HTTP security rules for the whole application.
 *
 * <p>API (this package): {@link com.example.mtp.accounts.AdminAccountUseCase} and the account types.
 * Internals: {@code application}, {@code infrastructure} (JDBC), {@code security}, {@code web} and {@code config}.
 */
@ApplicationModule(displayName = "Accounts and security", allowedDependencies = {})
package com.example.mtp.accounts;

import org.springframework.modulith.ApplicationModule;
