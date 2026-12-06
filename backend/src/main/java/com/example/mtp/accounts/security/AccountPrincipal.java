package com.example.mtp.accounts.security;

import com.example.mtp.accounts.Role;
import com.example.mtp.accounts.UserAccount;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/** Immutable Spring Security view of a {@link UserAccount}, used only while logging in. */
public record AccountPrincipal(String username, String passwordHash, String displayName, Role role, boolean enabled)
        implements UserDetails {

    static AccountPrincipal of(UserAccount account) {
        return new AccountPrincipal(account.username(), account.passwordHash(), account.displayName(),
                account.role(), account.enabled());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /** Keeps the password hash out of logs. */
    @Override
    public String toString() {
        return "AccountPrincipal[username=" + username + ", role=" + role + "]";
    }
}
