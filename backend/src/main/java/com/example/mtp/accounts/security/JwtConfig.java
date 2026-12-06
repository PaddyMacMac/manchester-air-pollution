package com.example.mtp.accounts.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

/** Signing and verification of the dashboard's bearer tokens (HMAC-SHA256, shared secret). */
@Slf4j
@Configuration(proxyBeanMethods = false)
class JwtConfig {

    private static final String HMAC_SHA256 = "HmacSHA256";
    private static final int MIN_SECRET_BYTES = 32;

    @Bean
    JwtSigningKey jwtSigningKey(JwtProperties properties) {
        if (!properties.hasSecret()) {
            log.warn("mtp.security.jwt.secret is not set: using a random signing key, so tokens end at restart. "
                    + "Set MTP_JWT_SECRET to keep users logged in.");
            var random = new byte[MIN_SECRET_BYTES];
            new SecureRandom().nextBytes(random);
            return new JwtSigningKey(new SecretKeySpec(random, HMAC_SHA256));
        }
        var bytes = properties.secret().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("mtp.security.jwt.secret must be at least " + MIN_SECRET_BYTES + " bytes long");
        }
        return new JwtSigningKey(new SecretKeySpec(bytes, HMAC_SHA256));
    }

    @Bean
    JwtEncoder jwtEncoder(JwtSigningKey signingKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(signingKey.key()));
    }

    @Bean
    JwtDecoder jwtDecoder(JwtSigningKey signingKey, JwtProperties properties) {
        var decoder = NimbusJwtDecoder.withSecretKey(signingKey.key()).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(properties.issuer()));
        return decoder;
    }

    /** Maps the {@code roles} claim to {@code ROLE_*} authorities. */
    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        var authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(TokenService.ROLES_CLAIM);
        authorities.setAuthorityPrefix("ROLE_");
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    /** Wrapper so the raw key is not injectable as a plain {@link SecretKey} elsewhere. */
    record JwtSigningKey(SecretKey key) {

        @Override
        public String toString() {
            return "JwtSigningKey[****]";
        }
    }
}
