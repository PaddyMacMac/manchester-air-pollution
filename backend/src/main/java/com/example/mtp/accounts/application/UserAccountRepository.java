package com.example.mtp.accounts.application;

import com.example.mtp.accounts.UserAccount;

import java.util.Optional;

/** Persistence of dashboard users. */
public interface UserAccountRepository {

    Optional<UserAccount> findByUsername(String username);

    void create(UserAccount account);
}
