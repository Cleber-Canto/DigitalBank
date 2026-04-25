package com.banco.credit.controller;

import com.banco.credit.dto.*;
import com.banco.credit.entity.CreditApplication;
import com.banco.credit.service.CreditService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/credit")
@RequiredArgsConstructor
public class CreditController {

    private final CreditService service;

    @PostMapping("/analyze")
    @ResponseStatus(HttpStatus.CREATED)
    public CreditResponse analyze(@RequestBody @Valid CreditRequest request) {
        return service.analyze(request);
    }

    @GetMapping("/history/{email}")
    public List<CreditApplication> history(@PathVariable String email) {
        return service.findByEmail(email);
    }
}
