package com.empresa.sistema.service;

import com.empresa.sistema.entity.FormaPagamento;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.entity.UnidadeMedida;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExportacaoServiceTest {

    @Mock
    private LancamentoFinanceiroRepository lancamentoRepository;
    @Mock
    private ProdutoRepository produtoRepository;

    @InjectMocks
    private ExportacaoService service;

    private final LocalDate inicio = LocalDate.of(2026, 12, 1);
    private final LocalDate fim = LocalDate.of(2026, 12, 31);

    private List<LancamentoFinanceiro> lancamentos() {
        return List.of(LancamentoFinanceiro.builder().id(1L).descricao("Venda; balcão \"semana\"")
                .tipo(TipoLancamento.RECEITA).categoria("Vendas").formaPagamento(FormaPagamento.CARTAO_CREDITO)
                .status(StatusLancamento.PAGO).valor(new BigDecimal("4380.5")).dataVencimento(LocalDate.of(2026, 12, 15))
                .parcelaNumero(2).parcelaTotal(3).build());
    }

    @Test
    void csvTemBomPontoEVirgulaEValoresEmPortugues() {
        when(lancamentoRepository.findParaExportacao(inicio, fim)).thenReturn(lancamentos());

        ExportacaoService.Arquivo arquivo = service.exportar(ExportacaoService.Formato.CSV, ExportacaoService.Tipo.FINANCEIRO, inicio, fim);

        byte[] b = arquivo.conteudo();
        assertThat(b[0] & 0xFF).isEqualTo(0xEF);
        assertThat(b[1] & 0xFF).isEqualTo(0xBB);
        assertThat(b[2] & 0xFF).isEqualTo(0xBF);
        String texto = new String(b, 3, b.length - 3, StandardCharsets.UTF_8);
        String[] linhas = texto.split("\r\n");
        assertThat(linhas[0]).startsWith("Vencimento;Descrição;Tipo");
        assertThat(linhas[1]).isEqualTo(
                "15/12/2026;\"Venda; balcão \"\"semana\"\"\";Receita;Vendas;Cartão de crédito;Pago;2/3;4380,50;");
        assertThat(arquivo.nome()).isEqualTo("prumo-financeiro-2026-12-01_2026-12-31.csv");
    }

    @Test
    void csvNeutralizaFormulas() {
        assertThat(ExportacaoService.escapar("=HYPERLINK(\"x\")")).startsWith("\"'=");
        assertThat(ExportacaoService.escapar("-12,50")).isEqualTo("-12,50");
    }

    @Test
    void pdfFinanceiroEEstoqueSaoGerados() {
        when(lancamentoRepository.findParaExportacao(inicio, fim)).thenReturn(lancamentos());
        when(produtoRepository.findAll(any(org.springframework.data.domain.Sort.class))).thenReturn(List.of(
                Produto.builder().nome("Café torrado 500 g").codigo("CAF-500").unidadeMedida(UnidadeMedida.UN)
                        .quantidadeEstoque(new BigDecimal("8")).estoqueMinimo(new BigDecimal("20"))
                        .precoCusto(BigDecimal.TEN).precoVenda(new BigDecimal("21.90")).ativo(true).build()));

        byte[] financeiro = service.exportar(ExportacaoService.Formato.PDF, ExportacaoService.Tipo.FINANCEIRO, inicio, fim).conteudo();
        byte[] estoque = service.exportar(ExportacaoService.Formato.PDF, ExportacaoService.Tipo.ESTOQUE, null, null).conteudo();

        assertThat(new String(financeiro, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        assertThat(new String(estoque, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
    }

    @Test
    void situacaoDoProduto() {
        Produto p = Produto.builder().ativo(true).quantidadeEstoque(BigDecimal.ZERO).estoqueMinimo(BigDecimal.ONE).build();
        assertThat(ExportacaoService.situacao(p)).isEqualTo("Sem estoque");
        p.setQuantidadeEstoque(BigDecimal.ONE);
        assertThat(ExportacaoService.situacao(p)).isEqualTo("Abaixo do mínimo");
        p.setQuantidadeEstoque(BigDecimal.TEN);
        assertThat(ExportacaoService.situacao(p)).isEqualTo("Normal");
        p.setAtivo(false);
        assertThat(ExportacaoService.situacao(p)).isEqualTo("Inativo");
    }

    @Test
    void parametrosInvalidos() {
        assertThatThrownBy(() -> ExportacaoService.parseFormato("xlsx")).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> ExportacaoService.parseTipo("usuarios")).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> service.exportar(ExportacaoService.Formato.CSV, ExportacaoService.Tipo.FINANCEIRO, fim, inicio))
                .isInstanceOf(BusinessException.class);
    }
}
