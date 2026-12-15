package com.empresa.sistema.service;

import com.empresa.sistema.dto.EscopoGrupo;
import com.empresa.sistema.dto.LancamentoRequest;
import com.empresa.sistema.dto.LancamentoResponse;
import com.empresa.sistema.dto.Repeticao;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.Recorrencia;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LancamentoFinanceiroServiceTest {

    @Mock
    private LancamentoFinanceiroRepository repository;
    @Mock
    private AtividadeService atividadeService;
    @Mock
    private UsuarioAtualService usuarioAtualService;

    @InjectMocks
    private LancamentoFinanceiroService service;

    private LancamentoRequest request(String valor, Repeticao repeticao, Integer parcelas, LocalDate vencimento) {
        LancamentoRequest r = new LancamentoRequest();
        r.setDescricao("Distribuidora Sul");
        r.setTipo(TipoLancamento.DESPESA);
        r.setValor(new BigDecimal(valor));
        r.setStatus(StatusLancamento.PAGO);
        r.setDataPagamento(LocalDate.of(2026, 12, 1));
        r.setDataVencimento(vencimento);
        r.setRepeticao(repeticao);
        r.setParcelas(parcelas);
        return r;
    }

    @SuppressWarnings("unchecked")
    private List<LancamentoFinanceiro> capturarSaveAll() {
        ArgumentCaptor<List<LancamentoFinanceiro>> captor = ArgumentCaptor.forClass(List.class);
        verify(repository).saveAll(captor.capture());
        return captor.getValue();
    }

    @Test
    void dividirMandaOsCentavosQueSobramParaAPrimeiraParcela() {
        List<BigDecimal> valores = LancamentoFinanceiroService.dividir(new BigDecimal("100.00"), 3);

        assertThat(valores).containsExactly(new BigDecimal("33.34"), new BigDecimal("33.33"), new BigDecimal("33.33"));
        assertThat(valores.stream().reduce(BigDecimal.ZERO, BigDecimal::add)).isEqualByComparingTo("100.00");
    }

    @Test
    void parceladoGeraAsParcelasMesAMes() {
        when(repository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        service.create(request("6450.00", Repeticao.PARCELADO, 3, LocalDate.of(2026, 1, 31)));

        List<LancamentoFinanceiro> parcelas = capturarSaveAll();
        assertThat(parcelas).hasSize(3);
        assertThat(parcelas).extracting(LancamentoFinanceiro::getDataVencimento).containsExactly(
                LocalDate.of(2026, 1, 31), LocalDate.of(2026, 2, 28), LocalDate.of(2026, 3, 31));
        assertThat(parcelas).extracting(LancamentoFinanceiro::getParcelaNumero).containsExactly(1, 2, 3);
        assertThat(parcelas).allSatisfy(p -> {
            assertThat(p.getParcelaTotal()).isEqualTo(3);
            assertThat(p.getRecorrencia()).isEqualTo(Recorrencia.PARCELADO);
            assertThat(p.getValor()).isEqualByComparingTo("2150.00");
        });
        assertThat(parcelas.stream().map(LancamentoFinanceiro::getGrupoId).distinct()).hasSize(1);
        // Só a primeira herda o status informado.
        assertThat(parcelas.get(0).getStatus()).isEqualTo(StatusLancamento.PAGO);
        assertThat(parcelas.get(1).getStatus()).isEqualTo(StatusLancamento.PENDENTE);
        assertThat(parcelas.get(1).getDataPagamento()).isNull();
    }

    @Test
    void mensalFixoGeraDozeMesesComOValorCheio() {
        when(repository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        service.create(request("412.37", Repeticao.MENSAL, null, LocalDate.of(2026, 12, 20)));

        List<LancamentoFinanceiro> itens = capturarSaveAll();
        assertThat(itens).hasSize(12);
        assertThat(itens).allSatisfy(l -> assertThat(l.getValor()).isEqualByComparingTo("412.37"));
        assertThat(itens.get(11).getDataVencimento()).isEqualTo(LocalDate.of(2027, 11, 20));
        assertThat(itens.get(0).getRecorrencia()).isEqualTo(Recorrencia.MENSAL);
    }

    @Test
    void repeticaoExigeVencimentoENumeroDeParcelasValido() {
        assertThatThrownBy(() -> service.create(request("10", Repeticao.PARCELADO, 3, null)))
                .isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> service.create(request("10", Repeticao.PARCELADO, 49, LocalDate.now())))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void naoRepeteCriaUmUnicoLancamento() {
        when(repository.save(any())).thenAnswer(inv -> {
            LancamentoFinanceiro l = inv.getArgument(0);
            l.setId(7L);
            return l;
        });

        LancamentoResponse r = service.create(request("50", null, null, null));

        assertThat(r.getGrupoId()).isNull();
        verify(atividadeService).registrar(eq(AcaoAtividade.CRIAR), eq("LANCAMENTO"), eq(7L), eq("Despesa criada · Distribuidora Sul"));
    }

    private List<LancamentoFinanceiro> grupo() {
        return List.of(
                LancamentoFinanceiro.builder().id(1L).descricao("A").grupoId("g").parcelaNumero(1).parcelaTotal(3)
                        .status(StatusLancamento.PAGO).valor(BigDecimal.TEN).tipo(TipoLancamento.DESPESA).build(),
                LancamentoFinanceiro.builder().id(2L).descricao("A").grupoId("g").parcelaNumero(2).parcelaTotal(3)
                        .status(StatusLancamento.PENDENTE).valor(BigDecimal.TEN).tipo(TipoLancamento.DESPESA).build(),
                LancamentoFinanceiro.builder().id(3L).descricao("A").grupoId("g").parcelaNumero(3).parcelaTotal(3)
                        .status(StatusLancamento.PENDENTE).valor(BigDecimal.TEN).tipo(TipoLancamento.DESPESA).build());
    }

    @Test
    void excluirEsteEOsProximosNaoApagaAsAnteriores() {
        List<LancamentoFinanceiro> g = grupo();
        when(repository.findById(2L)).thenReturn(Optional.of(g.get(1)));
        when(repository.findByGrupoIdOrderByParcelaNumeroAsc("g")).thenReturn(g);

        service.delete(2L, EscopoGrupo.PROXIMOS);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<LancamentoFinanceiro>> captor = ArgumentCaptor.forClass(List.class);
        verify(repository).deleteAll(captor.capture());
        assertThat(captor.getValue()).extracting(LancamentoFinanceiro::getId).containsExactlyInAnyOrder(2L, 3L);
    }

    @Test
    void operadorNaoExcluiLancamentoPago() {
        List<LancamentoFinanceiro> g = grupo();
        when(repository.findById(2L)).thenReturn(Optional.of(g.get(1)));
        when(repository.findByGrupoIdOrderByParcelaNumeroAsc("g")).thenReturn(g);
        when(usuarioAtualService.isAdmin()).thenReturn(false);

        assertThatThrownBy(() -> service.delete(2L, EscopoGrupo.TODOS))
                .isInstanceOf(AccessDeniedException.class);
        verify(repository, never()).deleteAll(anyList());
    }

    @Test
    void adminExcluiLancamentoPago() {
        List<LancamentoFinanceiro> g = grupo();
        when(repository.findById(1L)).thenReturn(Optional.of(g.get(0)));
        when(usuarioAtualService.isAdmin()).thenReturn(true);

        service.delete(1L, EscopoGrupo.ESTE);

        verify(repository).deleteAll(List.of(g.get(0)));
    }

    @Test
    void editarTodosAplicaOsDadosComunsSemMexerNasDatas() {
        List<LancamentoFinanceiro> g = grupo();
        g.get(2).setDataVencimento(LocalDate.of(2027, 3, 1));
        when(repository.findById(1L)).thenReturn(Optional.of(g.get(0)));
        when(repository.findByGrupoIdOrderByParcelaNumeroAsc("g")).thenReturn(g);
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        LancamentoRequest r = request("12.00", null, null, LocalDate.of(2027, 1, 1));
        r.setDescricao("Fornecedor novo");
        service.update(1L, r, EscopoGrupo.TODOS);

        assertThat(g).allSatisfy(l -> {
            assertThat(l.getDescricao()).isEqualTo("Fornecedor novo");
            assertThat(l.getValor()).isEqualByComparingTo("12.00");
        });
        assertThat(g.get(2).getDataVencimento()).isEqualTo(LocalDate.of(2027, 3, 1));
        assertThat(g.get(2).getStatus()).isEqualTo(StatusLancamento.PENDENTE);
    }

    @Test
    void marcarComoPagoDefineDataDePagamento() {
        LancamentoFinanceiro l = LancamentoFinanceiro.builder().id(9L).descricao("Venda balcão")
                .status(StatusLancamento.PENDENTE).tipo(TipoLancamento.RECEITA).valor(BigDecimal.ONE).build();
        when(repository.findById(9L)).thenReturn(Optional.of(l));
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        LancamentoResponse r = service.pagar(9L);

        assertThat(r.getStatus()).isEqualTo(StatusLancamento.PAGO);
        assertThat(r.getDataPagamento()).isEqualTo(LocalDate.now());
        verify(atividadeService).registrar(eq(AcaoAtividade.PAGAR), anyString(), eq(9L), eq("Venda balcão marcada como paga"));
    }

    @Test
    void cancelado_naoPodeSerPago() {
        LancamentoFinanceiro l = LancamentoFinanceiro.builder().id(9L).status(StatusLancamento.CANCELADO).build();
        when(repository.findById(9L)).thenReturn(Optional.of(l));

        assertThatThrownBy(() -> service.pagar(9L)).isInstanceOf(BusinessException.class);
    }

    @Test
    void jobDeVencidosDelegaAoRepositorio() {
        LocalDate hoje = LocalDate.of(2026, 12, 15);
        when(repository.marcarVencidos(hoje)).thenReturn(2);

        assertThat(service.marcarVencidos(hoje)).isEqualTo(2);
    }
}
