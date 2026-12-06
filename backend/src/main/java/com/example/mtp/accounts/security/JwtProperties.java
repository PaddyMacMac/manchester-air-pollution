package com.example.mtp.accounts.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param secret HMAC-SHA256 signing secret, at least 32 bytes. Blank means a random key per start,
 *               which logs everyone out on restart; set MTP_JWT_SECRET in any shared environment.
 * @param ttl    how long an access token stays valid
 * @param issuer value of the {@code iss} claim, checked on every request
 */
@ConfigurationProperties("mtp.security.jwt")
public record JwtProperties(String secret, Duration ttl, String issuer) {

    public JwtProperties {
        ttl = ttl == null ? Duration.ofHours(8) : ttl;
        issuer = issuer == null || issuer.isBlank() ? "manchester_air_pollution" : issuer;
    }

    public boolean hasSecret() {
        return secret != null && !secret.isBlank();
    }

    /** Keeps the secret out of logs. */
    @Override
    public String toString() {
        return "JwtProperties[ttl=" + ttl + ", issuer=" + issuer + ", secret=" + (hasSecret() ? "****" : "<random>") + "]";
    }
}
