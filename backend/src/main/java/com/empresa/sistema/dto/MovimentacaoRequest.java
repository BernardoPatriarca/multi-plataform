package com.empresa.sistema.dto;

import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.TipoMovimentacao;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Para ENTRADA e SAIDA, quantidade é o quanto entra ou sai (maior que zero).
 * Para AJUSTE (inventário), quantidade é o total contado na prateleira.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovimentacaoRequest {

    @NotNull(message = "Produto é obrigatório")
    private Long produtoId;

    @NotNull(message = "Tipo é obrigatório")
    private TipoMovimentacao tipo;

    @NotNull(message = "Quantidade é obrigatória")
    @DecimalMin(value = "0.0", message = "Quantidade não pode ser negativa")
    private BigDecimal quantidade;

    @NotNull(message = "Motivo é obrigatório")
    private MotivoMovimentacao motivo;

    @Size(max = 255, message = "Observação deve ter no máximo 255 caracteres")
    private String observacao;
}
