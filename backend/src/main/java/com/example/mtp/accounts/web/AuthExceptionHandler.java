package com.example.mtp.accounts.web;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Failed sign-ins as RFC 9457 problem details. Lives with the accounts module, which owns authentication. */
@Slf4j
@RestControllerAdvice
class AuthExceptionHandler {

    /** Same answer for unknown users, wrong passwords and disabled accounts. */
    @ExceptionHandler(AuthenticationException.class)
    ProblemDetail handleFailedLogin(AuthenticationException exception) {
        log.debug("Login rejected: {}", exception.getMessage());
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Incorrect username or password.");
        problem.setTitle("Login failed");
        return problem;
    }
}
