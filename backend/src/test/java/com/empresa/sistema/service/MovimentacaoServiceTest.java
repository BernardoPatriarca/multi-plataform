package com.empresa.sistema.service;

import com.empresa.sistema.dto.MovimentacaoRequest;
import com.empresa.sistema.dto.MovimentacaoResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.MovimentacaoEstoque;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.entity.UnidadeMedida;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.MovimentacaoEstoqueRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MovimentacaoServiceTest {

    @Mock
    private MovimentacaoEstoqueRepository movimentacaoRepository;
    @Mock
    private ProdutoRepository produtoRepository;
    @Mock
    private AtividadeService atividadeService;
    @Mock
    private UsuarioAtualService usuarioAtualService;

    @InjectMocks
    private MovimentacaoService service;

    private Produto produto;

    @BeforeEach
    void setUp() {
        produto = Produto.builder().id(1L).nome("Café torrado 500 g").codigo("CAF-500")
                .unidadeMedida(UnidadeMedida.UN).quantidadeEstoque(new BigDecimal("8")).estoqueMinimo(new BigDecimal("20"))
                .build();
        lenient().when(produtoRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(produto));
        lenient().when(movimentacaoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(usuarioAtualService.usuario())
                .thenReturn(Optional.of(Usuario.builder().id(5L).nome("Ana").build()));
    }

    private MovimentacaoRequest request(TipoMovimentacao tipo, String quantidade, MotivoMovimentacao motivo) {
        return MovimentacaoRequest.builder().produtoId(1L).tipo(tipo)
                .quantidade(new BigDecimal(quantidade)).motivo(motivo).build();
    }

    @Test
    void entradaSomaAoEstoqueERegistraAtividade() {
        MovimentacaoResponse r = service.registrar(request(TipoMovimentacao.ENTRADA, "48", MotivoMovimentacao.COMPRA));

        assertThat(produto.getQuantidadeEstoque()).isEqualByComparingTo("56");
        assertThat(r.getVariacao()).isEqualByComparingTo("48");
        assertThat(r.getSaldoAnterior()).isEqualByComparingTo("8");
        assertThat(r.getUsuarioNome()).isEqualTo("Ana");
        verify(atividadeService).registrar(eq(AcaoAtividade.MOVIMENTAR), eq("PRODUTO"), eq(1L),
                eq("Entrada de 48 un · Café torrado 500 g"));
    }

    @Test
    void saidaNaoPodeDeixarEstoqueNegativo() {
        assertThatThrownBy(() -> service.registrar(request(TipoMovimentacao.SAIDA, "9", MotivoMovimentacao.VENDA)))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("maior que o estoque disponível");

        assertThat(produto.getQuantidadeEstoque()).isEqualByComparingTo("8");
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    void saidaDeTodoOEstoqueZeraOProduto() {
        MovimentacaoResponse r = service.registrar(request(TipoMovimentacao.SAIDA, "8", MotivoMovimentacao.VENDA));

        assertThat(produto.getQuantidadeEstoque()).isEqualByComparingTo("0");
        assertThat(r.getVariacao()).isEqualByComparingTo("-8");
    }

    @Test
    void ajusteDeInventarioExigeAdmin() {
        when(usuarioAtualService.isAdmin()).thenReturn(false);

        assertThatThrownBy(() -> service.registrar(request(TipoMovimentacao.AJUSTE, "6", MotivoMovimentacao.INVENTARIO)))
                .isInstanceOf(AccessDeniedException.class);
        verify(produtoRepository, never()).findByIdForUpdate(any());
    }

    @Test
    void ajusteDefineOTotalContadoEForcaMotivoInventario() {
        when(usuarioAtualService.isAdmin()).thenReturn(true);

        MovimentacaoResponse r = service.registrar(request(TipoMovimentacao.AJUSTE, "6", MotivoMovimentacao.COMPRA));

        assertThat(produto.getQuantidadeEstoque()).isEqualByComparingTo("6");
        assertThat(r.getQuantidade()).isEqualByComparingTo("2");
        assertThat(r.getVariacao()).isEqualByComparingTo("-2");
        assertThat(r.getMotivo()).isEqualTo(MotivoMovimentacao.INVENTARIO);
    }

    @Test
    void ajusteIgualAoEstoqueAtualEhRecusado() {
        when(usuarioAtualService.isAdmin()).thenReturn(true);

        assertThatThrownBy(() -> service.registrar(request(TipoMovimentacao.AJUSTE, "8", MotivoMovimentacao.INVENTARIO)))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void quantidadeZeroEmEntradaEhRecusada() {
        assertThatThrownBy(() -> service.movimentar(produto, TipoMovimentacao.ENTRADA, BigDecimal.ZERO,
                MotivoMovimentacao.COMPRA, null))
                .isInstanceOf(BusinessException.class);
        verify(atividadeService, never()).registrar(any(), anyString(), any(), anyString());
    }

    @Test
    void descricaoDaAtividadeDeSaida() {
        MovimentacaoEstoque m = MovimentacaoEstoque.builder().produto(produto).tipo(TipoMovimentacao.SAIDA)
                .quantidade(new BigDecimal("12.000")).saldoAnterior(BigDecimal.TEN).saldoPosterior(BigDecimal.ZERO).build();
        assertThat(MovimentacaoService.descreverAtividade(m)).isEqualTo("Saída de 12 un · Café torrado 500 g");
    }
}
