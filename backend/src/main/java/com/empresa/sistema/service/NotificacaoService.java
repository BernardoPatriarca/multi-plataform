package com.empresa.sistema.service;

import com.empresa.sistema.dto.NotificacaoResponse;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Central de avisos do sino: contas vencidas, contas que vencem em 7 dias e produtos
 * abaixo do mínimo. Os avisos são calculados na hora; o "lido" fica no aparelho.
 */
@Service
@RequiredArgsConstructor
public class NotificacaoService {

    private static final int DIAS_A_VENCER = 7;
    private static final int LIMITE_POR_TIPO = 30;
    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");
    private static final DateTimeFormatter DIA_MES = DateTimeFormatter.ofPattern("dd/MM", PT_BR);

    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final ProdutoRepository produtoRepository;

    public List<NotificacaoResponse> listar() {
        LocalDate hoje = LocalDate.now();
        List<NotificacaoResponse> avisos = new ArrayList<>();

        for (LancamentoFinanceiro l : lancamentoRepository.findVencidos(hoje).stream().limit(LIMITE_POR_TIPO).toList()) {
            avisos.add(NotificacaoResponse.builder()
                    .id("vencido-" + l.getId())
                    .tipo(NotificacaoResponse.Tipo.VENCIDO)
                    .titulo("Conta vencida · " + l.getDescricao())
                    .descricao(moeda(l.getValor()) + venceuEm(l.getDataVencimento()))
                    .entidadeId(l.getId())
                    .data(l.getDataVencimento())
                    .build());
        }

        for (LancamentoFinanceiro l : lancamentoRepository.findPendentesEntre(hoje, hoje.plusDays(DIAS_A_VENCER))
                .stream().limit(LIMITE_POR_TIPO).toList()) {
            avisos.add(NotificacaoResponse.builder()
                    .id("avencer-" + l.getId())
                    .tipo(NotificacaoResponse.Tipo.A_VENCER)
                    .titulo(quando(l.getDataVencimento(), hoje) + " · " + l.getDescricao())
                    .descricao(moeda(l.getValor()))
                    .entidadeId(l.getId())
                    .data(l.getDataVencimento())
                    .build());
        }

        for (Produto p : produtoRepository.findEstoqueBaixo(PageRequest.of(0, LIMITE_POR_TIPO))) {
            String un = p.getUnidadeMedida().name().toLowerCase();
            avisos.add(NotificacaoResponse.builder()
                    .id("estoque-" + p.getId() + "-" + p.getQuantidadeEstoque().stripTrailingZeros().toPlainString())
                    .tipo(NotificacaoResponse.Tipo.ESTOQUE_BAIXO)
                    .titulo((p.getQuantidadeEstoque().signum() == 0 ? "Sem estoque · " : "Estoque baixo · ") + p.getNome())
                    .descricao(p.getQuantidadeEstoque().stripTrailingZeros().toPlainString() + " " + un
                            + " · mínimo " + p.getEstoqueMinimo().stripTrailingZeros().toPlainString())
                    .entidadeId(p.getId())
                    .data(hoje)
                    .build());
        }
        return avisos;
    }

    private static String quando(LocalDate data, LocalDate hoje) {
        if (data.equals(hoje)) {
            return "Vence hoje";
        }
        if (data.equals(hoje.plusDays(1))) {
            return "Vence amanhã";
        }
        return "Vence em " + DIA_MES.format(data);
    }

    private static String venceuEm(LocalDate data) {
        return data == null ? "" : " · venceu em " + DIA_MES.format(data);
    }

    static String moeda(BigDecimal valor) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(valor).replace(' ', ' ');
    }
}
