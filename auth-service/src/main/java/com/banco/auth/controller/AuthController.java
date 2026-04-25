package com.banco.auth.controller;

import com.banco.auth.dto.*;
import com.banco.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@RequestBody @Valid RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody @Valid LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@RequestHeader("Authorization") String bearer) {
        String token = bearer.replace("Bearer ", "");
        authService.logout(token);
    }

    @GetMapping("/validate")
    public boolean validate(@RequestHeader("Authorization") String bearer) {
        String token = bearer.replace("Bearer ", "");
        return !authService.isBlacklisted(token);
    }
}
