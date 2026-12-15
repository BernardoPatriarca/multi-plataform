package com.empresa.sistema.dto;

import com.empresa.sistema.entity.UnidadeMedida;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProdutoRequest {

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 150)
    private String nome;

    @NotBlank(message = "Código é obrigatório")
    @Size(max = 50)
    private String codigo;

    @Size(max = 50)
    private String codigoBarras;

    @Size(max = 100)
    private String categoria;

    private String descricao;

    @NotNull(message = "Unidade de medida é obrigatória")
    private UnidadeMedida unidadeMedida;

    @NotNull(message = "Preço de custo é obrigatório")
    @DecimalMin(value = "0.0", message = "Preço de custo não pode ser negativo")
    private BigDecimal precoCusto;

    @NotNull(message = "Preço de venda é obrigatório")
    @DecimalMin(value = "0.0", message = "Preço de venda não pode ser negativo")
    private BigDecimal precoVenda;

    /**
     * Usada só no cadastro: vira uma movimentação de ENTRADA (estoque inicial).
     * Depois disso a quantidade muda apenas por movimentação.
     */
    @DecimalMin(value = "0.0", message = "Quantidade em estoque não pode ser negativa")
    private BigDecimal quantidadeEstoque;

    @NotNull(message = "Estoque mínimo é obrigatório")
    @DecimalMin(value = "0.0", message = "Estoque mínimo não pode ser negativo")
    private BigDecimal estoqueMinimo;

    @Size(max = 150)
    private String fornecedor;

    @Size(max = 100)
    private String localizacao;

    private Boolean ativo;
}
