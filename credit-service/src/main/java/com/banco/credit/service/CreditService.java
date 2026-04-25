package com.banco.credit.service;

import com.banco.credit.dto.*;
import com.banco.credit.entity.CreditApplication;
import com.banco.credit.entity.CreditApplication.Status;
import com.banco.credit.repository.CreditApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CreditService {

    private static final BigDecimal INCOME_RATIO = new BigDecimal("0.30");
    private static final BigDecimal MIN_INCOME = new BigDecimal("1000.00");
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("500000.00");

    private final CreditApplicationRepository repository;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public CreditResponse analyze(CreditRequest request) {
        String reason = validate(request);
        Status status = reason == null ? Status.APPROVED : Status.REJECTED;

        CreditApplication application = CreditApplication.builder()
                .userEmail(request.userEmail())
                .userName(request.userName())
                .income(request.income())
                .requestedAmount(request.requestedAmount())
                .installments(request.installments())
                .status(status)
                .reason(reason)
                .build();

        repository.save(application);

        if (status == Status.APPROVED) {
            kafkaTemplate.send("credit.approved", new CreditApprovedEvent(
                    application.getId(),
                    request.userEmail(),
                    request.userName(),
                    request.requestedAmount(),
                    request.installments()
            ));
        }

        return new CreditResponse(
                application.getId(),
                status.name(),
                reason != null ? reason : "Crédito aprovado com sucesso",
                request.requestedAmount(),
                request.installments()
        );
    }

    public List<CreditApplication> findByEmail(String email) {
        return repository.findByUserEmailOrderByCreatedAtDesc(email);
    }

    private String validate(CreditRequest request) {
        if (request.income().compareTo(MIN_INCOME) < 0) {
            return "Renda mínima de R$ 1.000,00 necessária";
        }
        if (request.requestedAmount().compareTo(MAX_AMOUNT) > 0) {
            return "Valor máximo permitido é R$ 500.000,00";
        }
        BigDecimal maxInstallment = request.income().multiply(INCOME_RATIO);
        BigDecimal installmentValue = request.requestedAmount()
                .divide(BigDecimal.valueOf(request.installments()), 2, java.math.RoundingMode.HALF_UP);
        if (installmentValue.compareTo(maxInstallment) > 0) {
            return String.format("Parcela de R$ %.2f excede 30%% da renda (máx R$ %.2f)",
                    installmentValue, maxInstallment);
        }
        return null;
    }
}
