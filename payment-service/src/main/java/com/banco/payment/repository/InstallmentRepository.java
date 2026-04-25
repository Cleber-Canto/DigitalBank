package com.banco.payment.repository;

import com.banco.payment.entity.Installment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InstallmentRepository extends JpaRepository<Installment, Long> {
    List<Installment> findByContractIdOrderByNumber(Long contractId);
    long countByContractIdAndStatus(Long contractId, Installment.Status status);
}
