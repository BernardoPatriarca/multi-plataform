package com.empresa.sistema.dto;

import com.empresa.sistema.entity.FormaPagamento;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LancamentoRequest {

    @NotBlank(message = "Descrição é obrigatória")
    @Size(max = 200)
    private String descricao;

    @NotNull(message = "Tipo é obrigatório")
    private TipoLancamento tipo;

    @Size(max = 100)
    private String categoria;

    @NotNull(message = "Valor é obrigatório")
    @DecimalMin(value = "0.01", message = "Valor deve ser maior que zero")
    private BigDecimal valor;

    private FormaPagamento formaPagamento;

    private StatusLancamento status;

    private LocalDate dataVencimento;

    private LocalDate dataPagamento;

    private String observacoes;

    /** Só na criação: NAO_REPETE (padrão), PARCELADO (divide o valor) ou MENSAL (12 meses). */
    private Repeticao repeticao;

    @Min(value = 2, message = "Parcelado deve ter de 2 a 48 parcelas")
    @Max(value = 48, message = "Parcelado deve ter de 2 a 48 parcelas")
    private Integer parcelas;
}
