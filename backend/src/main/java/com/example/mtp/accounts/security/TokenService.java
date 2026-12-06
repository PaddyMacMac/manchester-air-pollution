package com.example.mtp.accounts.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.List;

/** Issues HS256-signed JWT access tokens after a successful login. */
@Component
@RequiredArgsConstructor
public class TokenService {

    public static final String ROLES_CLAIM = "roles";
    public static final String NAME_CLAIM = "name";

    private final JwtEncoder jwtEncoder;
    private final JwtProperties properties;
    private final Clock clock;

    public IssuedToken issue(AccountPrincipal principal) {
        var issuedAt = clock.instant();
        var expiresAt = issuedAt.plus(properties.ttl());
        var claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(principal.username())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .claim(NAME_CLAIM, principal.displayName())
                .claim(ROLES_CLAIM, List.of(principal.role().name()))
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        var token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedToken(token, expiresAt);
    }
}
