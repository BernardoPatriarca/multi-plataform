package com.empresa.sistema.dto;

import com.empresa.sistema.entity.Papel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Usado tanto para criacao quanto edicao. Na edicao, password pode vir vazio
 * (mantem a senha atual) ou preenchido (define uma nova senha).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UsuarioRequest {

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 150)
    private String nome;

    @NotBlank(message = "Login é obrigatório")
    @Size(max = 50)
    private String login;

    @Size(min = 8, max = 100, message = "Senha deve ter no mínimo 8 caracteres")
    @Pattern(
            regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
            message = "Senha deve conter pelo menos uma letra e um número"
    )
    private String password;

    @Email(message = "E-mail inválido")
    @Size(max = 150)
    private String email;

    private Boolean ativo;

    /** Só o ADMIN pode definir; vazio mantém o papel atual (ou OPERADOR na criação). */
    private Papel papel;
}
