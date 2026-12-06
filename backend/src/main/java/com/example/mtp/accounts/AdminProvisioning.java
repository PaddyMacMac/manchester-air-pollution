package com.example.mtp.accounts;

/** What happened when the administrator account was ensured at start-up. */
public sealed interface AdminProvisioning permits AdminProvisioning.Created, AdminProvisioning.AlreadyPresent {

    String username();

    record Created(String username) implements AdminProvisioning {
    }

    record AlreadyPresent(String username) implements AdminProvisioning {
    }
}
