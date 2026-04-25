package com.banco.payment.controller;

import com.banco.payment.entity.Contract;
import com.banco.payment.entity.Installment;
import com.banco.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService service;

    @GetMapping("/contracts/{email}")
    public List<Contract> contracts(@PathVariable String email) {
        return service.findContractsByEmail(email);
    }

    @GetMapping("/contracts/{contractId}/installments")
    public List<Installment> installments(@PathVariable Long contractId) {
        return service.findInstallmentsByContract(contractId);
    }

    @PostMapping("/installments/{id}/pay")
    public Installment pay(@PathVariable Long id) {
        return service.payInstallment(id);
    }
}
