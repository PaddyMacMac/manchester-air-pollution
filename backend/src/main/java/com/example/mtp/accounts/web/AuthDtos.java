package com.example.mtp.accounts.web;

import com.example.mtp.accounts.security.AccountPrincipal;
import com.example.mtp.accounts.security.TokenService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Sign-in request and response bodies; they exist only at the HTTP boundary. */
final class AuthDtos {

    private AuthDtos() {
    }

    record LoginRequest(
            @NotBlank @Size(max = 50) String username,
            @NotBlank @Size(max = 200) String password) {

        /** Keeps the password out of logs. */
        @Override
        public String toString() {
            return "LoginRequest[username=" + username + "]";
        }
    }

    record CurrentUser(String username, String displayName, List<String> roles) {

        static CurrentUser of(AccountPrincipal principal) {
            return new CurrentUser(principal.username(), principal.displayName(), List.of(principal.role().name()));
        }

        static CurrentUser of(Jwt jwt) {
            var roles = Objects.requireNonNullElse(jwt.getClaimAsStringList(TokenService.ROLES_CLAIM), List.<String>of());
            var name = Objects.requireNonNullElse(jwt.getClaimAsString(TokenService.NAME_CLAIM), jwt.getSubject());
            return new CurrentUser(jwt.getSubject(), name, roles);
        }
    }

    record TokenResponse(String accessToken, String tokenType, Instant expiresAt, CurrentUser user) {

        /** Keeps the token out of logs. */
        @Override
        public String toString() {
            return "TokenResponse[tokenType=" + tokenType + ", expiresAt=" + expiresAt + ", user=" + user + "]";
        }
    }
}
