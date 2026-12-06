/**
 * Shared kernel: the pieces every module may use. The base package holds
 * {@link com.example.mtp.shared.InvalidRequestException}; the {@code jdbc} named interface holds
 * the JDBC value conversions. {@code web} and {@code config} are internal beans.
 */
@ApplicationModule(displayName = "Shared", allowedDependencies = {})
package com.example.mtp.shared;

import org.springframework.modulith.ApplicationModule;
