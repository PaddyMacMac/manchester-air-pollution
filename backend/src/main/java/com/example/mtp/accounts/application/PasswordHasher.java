package com.example.mtp.accounts.application;

/** One-way password hashing (bcrypt in production). */
public interface PasswordHasher {

    String hash(CharSequence rawPassword);
}
