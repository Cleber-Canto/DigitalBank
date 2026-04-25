package com.banco.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Nome obrigatório")
        String name,

        @Email(message = "Email inválido")
        @NotBlank(message = "Email obrigatório")
        String email,

        @Size(min = 6, message = "Senha mínimo 6 caracteres")
        @NotBlank(message = "Senha obrigatória")
        String password
) {}
