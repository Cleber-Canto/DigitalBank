package com.banco.credit.repository;

import com.banco.credit.entity.CreditApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CreditApplicationRepository extends JpaRepository<CreditApplication, Long> {
    List<CreditApplication> findByUserEmailOrderByCreatedAtDesc(String email);
}
