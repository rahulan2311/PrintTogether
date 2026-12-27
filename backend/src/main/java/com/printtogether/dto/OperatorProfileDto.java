package com.printtogether.dto;

import com.printtogether.entity.UserRole;

public record OperatorProfileDto(
        Long id,
        UserRole role,
        String fullName,
        String mobile
) {
}
