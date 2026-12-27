package com.printtogether.dto;

import com.printtogether.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OperatorOrderStatusRequest(
        @NotNull(message = "Target status is required.")
        OrderStatus status,

        @Size(max = 500, message = "Note is too long.")
        String note
) {
}
