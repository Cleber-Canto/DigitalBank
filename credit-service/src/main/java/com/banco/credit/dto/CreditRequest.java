package com.banco.credit.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreditRequest(
        @NotBlank String userEmail,
        @NotBlank String userName,
        @NotNull @Positive BigDecimal income,
        @NotNull @Positive BigDecimal requestedAmount,
        @NotNull @Min(1) @Max(60) Integer installments
) {}
