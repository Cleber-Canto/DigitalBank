package com.banco.credit.dto;

import java.math.BigDecimal;

public record CreditResponse(
        Long applicationId,
        String status,
        String message,
        BigDecimal approvedAmount,
        Integer installments
) {}
