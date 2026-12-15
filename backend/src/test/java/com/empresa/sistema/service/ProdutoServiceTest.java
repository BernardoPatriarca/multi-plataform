package com.empresa.sistema.service;

import com.empresa.sistema.dto.ProdutoRequest;
import com.empresa.sistema.dto.ProdutoResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.entity.UnidadeMedida;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.ProdutoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProdutoServiceTest {

    @Mock
    private ProdutoRepository produtoRepository;
    @Mock
    private MovimentacaoService movimentacaoService;
    @Mock
    private AtividadeService atividadeService;
    @Mock
    private ProdutoFotoService produtoFotoService;

    @InjectMocks
    private ProdutoService service;

    private ProdutoRequest request(String quantidade) {
        ProdutoRequest r = new ProdutoRequest();
        r.setNome("Leite integral 1 L");
        r.setCodigo("LEI-001");
        r.setCodigoBarras("  ");
        r.setUnidadeMedida(UnidadeMedida.UN);
        r.setPrecoCusto(new BigDecimal("4.10"));
        r.setPrecoVenda(new BigDecimal("5.99"));
        r.setQuantidadeEstoque(quantidade == null ? null : new BigDecimal(quantidade));
        r.setEstoqueMinimo(new BigDecimal("40"));
        return r;
    }

    @Test
    void cadastroComQuantidadeInicialGeraMovimentacaoDeEntrada() {
        when(produtoRepository.save(any())).thenAnswer(inv -> {
            Produto p = inv.getArgument(0);
            p.setId(10L);
            return p;
        });

        ProdutoResponse r = service.create(request("96"));

        verify(movimentacaoService).movimentar(any(Produto.class), eq(TipoMovimentacao.ENTRADA),
                eq(new BigDecimal("96")), eq(MotivoMovimentacao.INVENTARIO), eq("Estoque inicial"));
        verify(atividadeService).registrar(eq(AcaoAtividade.CRIAR), eq("PRODUTO"), eq(10L), anyString());
        assertThat(r.getCodigoBarras()).isNull();
    }

    @Test
    void cadastroSemQuantidadeNaoGeraMovimentacao() {
        when(produtoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.create(request(null));

        verify(movimentacaoService, never()).movimentar(any(), any(), any(), any(), any());
    }

    @Test
    void cadastroComCodigoRepetidoEhRecusado() {
        when(produtoRepository.existsByCodigo("LEI-001")).thenReturn(true);

        assertThatThrownBy(() -> service.create(request("1"))).isInstanceOf(BusinessException.class);
    }

    @Test
    void edicaoIgnoraQuantidadeEmEstoque() {
        Produto existente = Produto.builder().id(3L).nome("Leite").codigo("LEI-001").unidadeMedida(UnidadeMedida.UN)
                .quantidadeEstoque(new BigDecimal("12")).estoqueMinimo(BigDecimal.ONE)
                .precoCusto(BigDecimal.ONE).precoVenda(BigDecimal.TEN).ativo(true).build();
        when(produtoRepository.findById(3L)).thenReturn(Optional.of(existente));
        when(produtoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ProdutoResponse r = service.update(3L, request("999"));

        assertThat(r.getQuantidadeEstoque()).isEqualByComparingTo("12");
        assertThat(r.getNome()).isEqualTo("Leite integral 1 L");
        verify(movimentacaoService, never()).movimentar(any(), any(), any(), any(), any());
    }

    @Test
    void situacaoDesconhecidaViraTodos() {
        when(produtoRepository.search(eq(""), eq(""), eq(""), any()))
                .thenReturn(org.springframework.data.domain.Page.empty());

        service.search(null, null, "qualquer", org.springframework.data.domain.PageRequest.of(0, 10));

        verify(produtoRepository).search(eq(""), eq(""), eq(""), any());
    }
}
