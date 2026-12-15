package com.empresa.sistema.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Contagens dos segmentos da tela de Estoque. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProdutoContagemResponse {

    private long todos;
    private long abaixoMinimo;
    private long semEstoque;
    private long inativos;
}
