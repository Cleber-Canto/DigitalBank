package com.banco.payment.dto;

import java.math.BigDecimal;

public record CreditApprovedEvent(
        Long applicationId,
        String userEmail,
        String userName,
        BigDecimal amount,
        Integer installments
) {}
