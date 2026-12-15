package com.empresa.sistema.dto;

import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.MovimentacaoEstoque;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.entity.UnidadeMedida;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovimentacaoResponse {

    private Long id;
    private Long produtoId;
    private String produtoNome;
    private String produtoCodigo;
    private UnidadeMedida unidadeMedida;
    private TipoMovimentacao tipo;
    private BigDecimal quantidade;
    /** Diferença com sinal (positivo entrou, negativo saiu). */
    private BigDecimal variacao;
    private BigDecimal saldoAnterior;
    private BigDecimal saldoPosterior;
    private MotivoMovimentacao motivo;
    private String observacao;
    private String usuarioNome;
    private LocalDateTime data;

    public static MovimentacaoResponse fromEntity(MovimentacaoEstoque m) {
        return MovimentacaoResponse.builder()
                .id(m.getId())
                .produtoId(m.getProduto().getId())
                .produtoNome(m.getProduto().getNome())
                .produtoCodigo(m.getProduto().getCodigo())
                .unidadeMedida(m.getProduto().getUnidadeMedida())
                .tipo(m.getTipo())
                .quantidade(m.getQuantidade())
                .variacao(m.getSaldoPosterior().subtract(m.getSaldoAnterior()))
                .saldoAnterior(m.getSaldoAnterior())
                .saldoPosterior(m.getSaldoPosterior())
                .motivo(m.getMotivo())
                .observacao(m.getObservacao())
                .usuarioNome(m.getUsuarioNome())
                .data(m.getData())
                .build();
    }
}
