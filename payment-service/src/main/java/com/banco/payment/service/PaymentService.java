package com.banco.payment.service;

import com.banco.payment.dto.CreditApprovedEvent;
import com.banco.payment.entity.Contract;
import com.banco.payment.entity.Installment;
import com.banco.payment.repository.ContractRepository;
import com.banco.payment.repository.InstallmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final ContractRepository contractRepository;
    private final InstallmentRepository installmentRepository;

    @KafkaListener(topics = "credit.approved", groupId = "payment-group")
    @Transactional
    public void onCreditApproved(CreditApprovedEvent event) {
        log.info("Contrato recebido para: {} - R$ {}", event.userEmail(), event.amount());

        BigDecimal installmentValue = event.amount()
                .divide(BigDecimal.valueOf(event.installments()), 2, RoundingMode.HALF_UP);

        Contract contract = Contract.builder()
                .creditApplicationId(event.applicationId())
                .userEmail(event.userEmail())
                .userName(event.userName())
                .totalAmount(event.amount())
                .totalInstallments(event.installments())
                .installmentValue(installmentValue)
                .status(Contract.Status.ACTIVE)
                .build();

        contractRepository.save(contract);

        List<Installment> installments = new ArrayList<>();
        for (int i = 1; i <= event.installments(); i++) {
            installments.add(Installment.builder()
                    .contract(contract)
                    .number(i)
                    .value(installmentValue)
                    .dueDate(LocalDate.now().plusMonths(i))
                    .status(Installment.Status.PENDING)
                    .build());
        }
        installmentRepository.saveAll(installments);
        log.info("Contrato {} criado com {} parcelas", contract.getId(), event.installments());
    }

    @Transactional
    public Installment payInstallment(Long installmentId) {
        Installment installment = installmentRepository.findById(installmentId)
                .orElseThrow(() -> new IllegalArgumentException("Parcela não encontrada"));

        if (installment.getStatus() == Installment.Status.PAID) {
            throw new IllegalArgumentException("Parcela já foi paga");
        }

        installment.setStatus(Installment.Status.PAID);
        installment.setPaidAt(LocalDateTime.now());
        installmentRepository.save(installment);

        checkContractCompletion(installment.getContract());
        return installment;
    }

    private void checkContractCompletion(Contract contract) {
        long pending = installmentRepository
                .countByContractIdAndStatus(contract.getId(), Installment.Status.PENDING);
        if (pending == 0) {
            contract.setStatus(Contract.Status.PAID);
            contractRepository.save(contract);
        }
    }

    public List<Contract> findContractsByEmail(String email) {
        return contractRepository.findByUserEmailOrderByCreatedAtDesc(email);
    }

    public List<Installment> findInstallmentsByContract(Long contractId) {
        return installmentRepository.findByContractIdOrderByNumber(contractId);
    }
}
