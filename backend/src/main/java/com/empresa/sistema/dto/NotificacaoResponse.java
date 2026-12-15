package com.empresa.sistema.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Aviso da central de notificações. O id é estável (ex.: "vencido-12") para que o app
 * guarde localmente quais já foram lidos.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificacaoResponse {

    public enum Tipo { VENCIDO, A_VENCER, ESTOQUE_BAIXO }

    private String id;
    private Tipo tipo;
    private String titulo;
    private String descricao;
    private Long entidadeId;
    private LocalDate data;
}
