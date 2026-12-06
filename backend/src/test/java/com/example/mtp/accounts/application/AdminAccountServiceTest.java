package com.example.mtp.accounts.application;

import com.example.mtp.accounts.AdminAccountRequest;
import com.example.mtp.accounts.AdminProvisioning;
import com.example.mtp.accounts.Role;
import com.example.mtp.accounts.UserAccount;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Creating the first administrator. */
class AdminAccountServiceTest {

    private final InMemoryAccounts accounts = new InMemoryAccounts();
    private final AdminAccountService admins = new AdminAccountService(accounts, raw -> "hashed:" + raw);

    @Test
    void createsTheAdministratorWithAHashedPasswordOnce() {
        var request = new AdminAccountRequest("admin", "Administrator", "manchester-dev");

        var first = admins.ensureAdmin(request);
        var second = admins.ensureAdmin(request);

        assertInstanceOf(AdminProvisioning.Created.class, first);
        assertInstanceOf(AdminProvisioning.AlreadyPresent.class, second);
        var stored = accounts.byName.get("admin");
        assertEquals("hashed:manchester-dev", stored.passwordHash());
        assertEquals(Role.ADMIN, stored.role());
        assertTrue(stored.enabled());
        assertEquals(1, accounts.created);
    }

    @Test
    void refusesShortAdministratorPasswordsAndKeepsThemOutOfToString() {
        assertThrows(IllegalArgumentException.class, () -> new AdminAccountRequest("admin", "Administrator", "abc"));
        assertFalse(new AdminAccountRequest("admin", "Administrator", "manchester-dev").toString().contains("manchester-dev"));
    }

    @Test
    void refusesUsernamesWithSpacesOrSymbols() {
        assertThrows(IllegalArgumentException.class,
                () -> new UserAccount("an admin", "hash", "Administrator", Role.ADMIN, true));
        assertThrows(IllegalArgumentException.class,
                () -> new UserAccount("ad", "hash", "Administrator", Role.ADMIN, true));
    }

    private static final class InMemoryAccounts implements UserAccountRepository {

        final Map<String, UserAccount> byName = new HashMap<>();
        int created;

        @Override
        public Optional<UserAccount> findByUsername(String username) {
            return Optional.ofNullable(byName.get(username));
        }

        @Override
        public void create(UserAccount account) {
            byName.put(account.username(), account);
            created++;
        }
    }
}
