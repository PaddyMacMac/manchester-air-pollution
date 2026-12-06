package com.example.mtp.accounts.infrastructure;

import com.example.mtp.accounts.Role;
import com.example.mtp.accounts.UserAccount;
import com.example.mtp.accounts.application.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JdbcUserAccountRepository implements UserAccountRepository {

    private static final String FIND_BY_USERNAME = """
            SELECT username, password_hash, display_name, role, enabled
            FROM app_users
            WHERE username = :username
            """;

    private static final String INSERT = """
            INSERT INTO app_users (username, password_hash, display_name, role, enabled)
            VALUES (:username, :passwordHash, :displayName, :role, :enabled)
            """;

    private final JdbcClient jdbcClient;

    @Override
    public Optional<UserAccount> findByUsername(String username) {
        return jdbcClient.sql(FIND_BY_USERNAME)
                .param("username", username)
                .query((rs, _) -> new UserAccount(
                        rs.getString("username"),
                        rs.getString("password_hash"),
                        rs.getString("display_name"),
                        Role.valueOf(rs.getString("role")),
                        rs.getBoolean("enabled")))
                .optional();
    }

    @Override
    public void create(UserAccount account) {
        jdbcClient.sql(INSERT)
                .param("username", account.username())
                .param("passwordHash", account.passwordHash())
                .param("displayName", account.displayName())
                .param("role", account.role().name())
                .param("enabled", account.enabled())
                .update();
    }
}
