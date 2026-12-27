package com.printtogether.security;

import com.printtogether.entity.UserRole;

import java.io.Serializable;

/**
 * Serializable principal stored in the server-side Spring Security HTTP session.
 */
public record AuthenticatedUser(
        Long userId,
        UserRole role,
        String mobile,
        String fullName
) implements Serializable {
}
