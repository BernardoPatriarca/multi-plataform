package com.empresa.sistema.service;

import com.empresa.sistema.dto.CategoriaValorResponse;
import com.empresa.sistema.dto.DashboardResponse;
import com.empresa.sistema.dto.FinanceiroMensalResponse;
import com.empresa.sistema.dto.LancamentoResponse;
import com.empresa.sistema.dto.ProdutoEstoqueBaixoResponse;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import com.empresa.sistema.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private static final int MESES_HISTORICO = 6;
    private static final int LIMITE_ESTOQUE_BAIXO = 8;
    private static final int DIAS_A_VENCER = 7;
    private static final int LIMITE_LISTAS = 5;
    private static final DateTimeFormatter MES_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final String[] MESES_LABEL = {
            "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    };

    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final ProdutoRepository produtoRepository;
    private final UsuarioRepository usuarioRepository;

    /** Períodos do seletor do Início/Relatórios. */
    public enum Periodo { SETE_DIAS, MES, TRIMESTRE, ANO }

    /** Intervalo fechado [inicio, fim] do período e o intervalo anterior de mesmo tamanho. */
    public record Intervalo(LocalDate inicio, LocalDate fim, LocalDate inicioAnterior, LocalDate fimAnterior) {
    }

    public static Periodo parsePeriodo(String valor) {
        if (valor == null || valor.isBlank()) {
            return Periodo.MES;
        }
        return switch (valor.trim().toUpperCase()) {
            case "7D", "SETE_DIAS", "7_DIAS" -> Periodo.SETE_DIAS;
            case "TRIMESTRE" -> Periodo.TRIMESTRE;
            case "ANO" -> Periodo.ANO;
            default -> Periodo.MES;
        };
    }

    /**
     * 7 dias: hoje e os 6 anteriores. Este mês, trimestre e ano: do primeiro dia ao último
     * dia do calendário (inclui contas que ainda vão vencer no período).
     */
    public static Intervalo intervalo(Periodo periodo, LocalDate hoje) {
        return switch (periodo) {
            case SETE_DIAS -> new Intervalo(hoje.minusDays(6), hoje, hoje.minusDays(13), hoje.minusDays(7));
            case MES -> {
                YearMonth mes = YearMonth.from(hoje);
                YearMonth anterior = mes.minusMonths(1);
                yield new Intervalo(mes.atDay(1), mes.atEndOfMonth(), anterior.atDay(1), anterior.atEndOfMonth());
            }
            case TRIMESTRE -> {
                int primeiroMes = ((hoje.getMonthValue() - 1) / 3) * 3 + 1;
                LocalDate inicio = LocalDate.of(hoje.getYear(), primeiroMes, 1);
                LocalDate fim = inicio.plusMonths(3).minusDays(1);
                yield new Intervalo(inicio, fim, inicio.minusMonths(3), inicio.minusDays(1));
            }
            case ANO -> new Intervalo(LocalDate.of(hoje.getYear(), 1, 1), LocalDate.of(hoje.getYear(), 12, 31),
                    LocalDate.of(hoje.getYear() - 1, 1, 1), LocalDate.of(hoje.getYear() - 1, 12, 31));
        };
    }

    public DashboardResponse dashboard() {
        return dashboard(null);
    }

    public DashboardResponse dashboard(String periodoParam) {
        BigDecimal totalReceitas = lancamentoRepository.sumReceitas();
        BigDecimal totalDespesas = lancamentoRepository.sumDespesas();
        LocalDate hoje = LocalDate.now();

        Periodo periodo = parsePeriodo(periodoParam);
        Intervalo intervalo = intervalo(periodo, hoje);
        BigDecimal receitasPeriodo = lancamentoRepository.sumPorTipoEntre(TipoLancamento.RECEITA, intervalo.inicio(), intervalo.fim());
        BigDecimal despesasPeriodo = lancamentoRepository.sumPorTipoEntre(TipoLancamento.DESPESA, intervalo.inicio(), intervalo.fim());
        BigDecimal receitasAnterior = lancamentoRepository.sumPorTipoEntre(TipoLancamento.RECEITA, intervalo.inicioAnterior(), intervalo.fimAnterior());
        BigDecimal despesasAnterior = lancamentoRepository.sumPorTipoEntre(TipoLancamento.DESPESA, intervalo.inicioAnterior(), intervalo.fimAnterior());

        List<LancamentoFinanceiro> vencidos = lancamentoRepository.findVencidos(hoje);
        List<LancamentoFinanceiro> aVencer = lancamentoRepository.findPendentesEntre(hoje, hoje.plusDays(DIAS_A_VENCER));

        return DashboardResponse.builder()
                .periodo(periodo.name())
                .periodoInicio(intervalo.inicio())
                .periodoFim(intervalo.fim())
                .receitasPeriodo(receitasPeriodo)
                .despesasPeriodo(despesasPeriodo)
                .saldoPeriodo(receitasPeriodo.subtract(despesasPeriodo))
                .qtdReceitasPeriodo(lancamentoRepository.countPorTipoEntre(TipoLancamento.RECEITA, intervalo.inicio(), intervalo.fim()))
                .qtdDespesasPeriodo(lancamentoRepository.countPorTipoEntre(TipoLancamento.DESPESA, intervalo.inicio(), intervalo.fim()))
                .receitasAnterior(receitasAnterior)
                .despesasAnterior(despesasAnterior)
                .saldoAnterior(receitasAnterior.subtract(despesasAnterior))
                .valorCustoEstoque(produtoRepository.sumCustoEstoque())
                .contasVencidas(vencidos.stream().limit(LIMITE_LISTAS).map(LancamentoResponse::fromEntity).toList())
                .totalVencido(somar(vencidos))
                .contasAVencer(aVencer.stream().limit(LIMITE_LISTAS).map(LancamentoResponse::fromEntity).toList())
                .totalAVencer(somar(aVencer))
                .ultimosLancamentos(lancamentoRepository.findTop5ByOrderByDataCriacaoDescIdDesc().stream()
                        .map(LancamentoResponse::fromEntity).toList())
                .lancamentosVencidos(vencidos.size())
                .totalUsuarios(usuarioRepository.count())
                .totalProdutos(produtoRepository.countByAtivoTrue())
                .totalProdutosEstoqueBaixo(produtoRepository.countEstoqueBaixo())
                .valorTotalEstoque(produtoRepository.sumValorEstoque())
                .totalReceitas(totalReceitas)
                .totalDespesas(totalDespesas)
                .saldo(totalReceitas.subtract(totalDespesas))
                .lancamentosPendentes(lancamentoRepository.countByStatus(StatusLancamento.PENDENTE))
                .lancamentosAVencer(lancamentoRepository.countByStatusAndDataVencimentoBetween(
                        StatusLancamento.PENDENTE, hoje, hoje.plusDays(DIAS_A_VENCER)))
                .financeiroMensal(financeiroMensal())
                .despesasPorCategoria(categoriaFinanceiro(TipoLancamento.DESPESA))
                .receitasPorCategoria(categoriaFinanceiro(TipoLancamento.RECEITA))
                .estoquePorCategoria(estoquePorCategoria())
                .produtosEstoqueBaixo(produtosEstoqueBaixo())
                .build();
    }

    private static BigDecimal somar(List<LancamentoFinanceiro> lancamentos) {
        return lancamentos.stream().map(LancamentoFinanceiro::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private List<FinanceiroMensalResponse> financeiroMensal() {
        YearMonth mesAtual = YearMonth.now();
        LocalDate inicio = mesAtual.minusMonths(MESES_HISTORICO - 1L).atDay(1);
        List<LancamentoFinanceiro> lancamentos = lancamentoRepository.findParaRelatorioMensal(inicio);

        Map<YearMonth, BigDecimal[]> agrupado = new LinkedHashMap<>();
        for (int i = MESES_HISTORICO - 1; i >= 0; i--) {
            agrupado.put(mesAtual.minusMonths(i), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        }

        for (LancamentoFinanceiro lancamento : lancamentos) {
            YearMonth referencia = YearMonth.from(lancamento.getDataVencimento());
            BigDecimal[] valores = agrupado.get(referencia);
            if (valores == null) {
                continue;
            }
            if (lancamento.getTipo() == TipoLancamento.RECEITA) {
                valores[0] = valores[0].add(lancamento.getValor());
            } else {
                valores[1] = valores[1].add(lancamento.getValor());
            }
        }

        List<FinanceiroMensalResponse> resultado = new ArrayList<>();
        for (Map.Entry<YearMonth, BigDecimal[]> entry : agrupado.entrySet()) {
            YearMonth mes = entry.getKey();
            BigDecimal receitas = entry.getValue()[0];
            BigDecimal despesas = entry.getValue()[1];
            resultado.add(FinanceiroMensalResponse.builder()
                    .mes(mes.format(MES_FORMATTER))
                    .mesLabel(MESES_LABEL[mes.getMonthValue() - 1] + "/" + String.valueOf(mes.getYear()).substring(2))
                    .receitas(receitas)
                    .despesas(despesas)
                    .saldo(receitas.subtract(despesas))
                    .build());
        }
        return resultado;
    }

    private List<CategoriaValorResponse> categoriaFinanceiro(TipoLancamento tipo) {
        return lancamentoRepository.sumPorCategoria(tipo).stream()
                .map(projecao -> CategoriaValorResponse.builder()
                        .categoria(projecao.getCategoria())
                        .valor(projecao.getTotal())
                        .build())
                .toList();
    }

    private List<CategoriaValorResponse> estoquePorCategoria() {
        return produtoRepository.resumoPorCategoria().stream()
                .map(projecao -> CategoriaValorResponse.builder()
                        .categoria(projecao.getCategoria())
                        .valor(projecao.getValor())
                        .quantidade(projecao.getQuantidade())
                        .build())
                .toList();
    }

    private List<ProdutoEstoqueBaixoResponse> produtosEstoqueBaixo() {
        return produtoRepository.findEstoqueBaixo(PageRequest.of(0, LIMITE_ESTOQUE_BAIXO)).stream()
                .map(ProdutoEstoqueBaixoResponse::fromEntity)
                .toList();
    }
}
