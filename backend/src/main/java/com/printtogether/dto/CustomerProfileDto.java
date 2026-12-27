package com.printtogether.dto;

import com.printtogether.entity.UserRole;

public record CustomerProfileDto(
        Long id,
        UserRole role,
        String fullName,
        String mobile,
        String email,
        boolean profileComplete
) {
}
