package com.example.mtp.accounts.web;

import com.example.mtp.accounts.security.AccountPrincipal;
import com.example.mtp.accounts.security.TokenService;
import com.example.mtp.accounts.web.AuthDtos.CurrentUser;
import com.example.mtp.accounts.web.AuthDtos.LoginRequest;
import com.example.mtp.accounts.web.AuthDtos.TokenResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
class AuthController {

    private static final String BEARER = "Bearer";

    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;

    /** Exchanges a username and password for a bearer token. Wrong credentials give 401. */
    @PostMapping("/login")
    TokenResponse login(@Valid @RequestBody LoginRequest request) {
        var authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username(), request.password()));
        if (!(authentication.getPrincipal() instanceof AccountPrincipal principal)) {
            throw new IllegalStateException("Unexpected principal type after login");
        }
        var token = tokenService.issue(principal);
        return new TokenResponse(token.value(), BEARER, token.expiresAt(), CurrentUser.of(principal));
    }

    @GetMapping("/me")
    CurrentUser me(@AuthenticationPrincipal Jwt jwt) {
        return CurrentUser.of(jwt);
    }
}
