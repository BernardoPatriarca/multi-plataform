package com.empresa.sistema.service;

import com.empresa.sistema.entity.FormaPagamento;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Exporta relatórios em CSV (UTF-8 com BOM e ";" para abrir certo no Excel em português)
 * ou PDF simples com a assinatura do Prumo no topo.
 */
@Service
@RequiredArgsConstructor
public class ExportacaoService {

    public enum Formato { CSV, PDF }

    public enum Tipo { FINANCEIRO, ESTOQUE }

    public record Arquivo(byte[] conteudo, String nome, String contentType) {
    }

    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm");
    private static final DateTimeFormatter ARQUIVO = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final byte[] BOM = {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF};

    private static final Color NAVY = new Color(0x0B, 0x1F, 0x3A);
    private static final Color MUTED = new Color(0x64, 0x74, 0x8B);
    private static final Color BORDA = new Color(0xE2, 0xE8, 0xF0);
    private static final Color CABECALHO = new Color(0xEE, 0xF2, 0xF7);

    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final ProdutoRepository produtoRepository;

    public static Formato parseFormato(String valor) {
        try {
            return Formato.valueOf(valor.trim().toUpperCase());
        } catch (RuntimeException e) {
            throw new BusinessException("Formato inválido. Use csv ou pdf");
        }
    }

    public static Tipo parseTipo(String valor) {
        try {
            return Tipo.valueOf(valor.trim().toUpperCase());
        } catch (RuntimeException e) {
            throw new BusinessException("Tipo inválido. Use financeiro ou estoque");
        }
    }

    public Arquivo exportar(Formato formato, Tipo tipo, LocalDate inicio, LocalDate fim) {
        LocalDate hoje = LocalDate.now();
        LocalDate de = inicio == null ? hoje.withDayOfMonth(1) : inicio;
        LocalDate ate = fim == null ? hoje.withDayOfMonth(hoje.lengthOfMonth()) : fim;
        if (ate.isBefore(de)) {
            throw new BusinessException("A data final deve ser depois da inicial");
        }

        String base = tipo == Tipo.FINANCEIRO
                ? "prumo-financeiro-" + ARQUIVO.format(de) + "_" + ARQUIVO.format(ate)
                : "prumo-estoque-" + ARQUIVO.format(hoje);

        if (tipo == Tipo.FINANCEIRO) {
            List<LancamentoFinanceiro> lancamentos = lancamentoRepository.findParaExportacao(de, ate);
            return formato == Formato.CSV
                    ? new Arquivo(csvFinanceiro(lancamentos), base + ".csv", "text/csv; charset=UTF-8")
                    : new Arquivo(pdfFinanceiro(lancamentos, de, ate), base + ".pdf", "application/pdf");
        }
        List<Produto> produtos = produtoRepository.findAll(Sort.by("nome"));
        return formato == Formato.CSV
                ? new Arquivo(csvEstoque(produtos), base + ".csv", "text/csv; charset=UTF-8")
                : new Arquivo(pdfEstoque(produtos), base + ".pdf", "application/pdf");
    }

    // ------------------------------------------------------------------ CSV

    byte[] csvFinanceiro(List<LancamentoFinanceiro> lancamentos) {
        StringBuilder sb = new StringBuilder();
        linha(sb, "Vencimento", "Descrição", "Tipo", "Categoria", "Forma de pagamento", "Status", "Parcela",
                "Valor", "Pagamento");
        for (LancamentoFinanceiro l : lancamentos) {
            linha(sb,
                    data(l.getDataVencimento()),
                    l.getDescricao(),
                    l.getTipo() == TipoLancamento.RECEITA ? "Receita" : "Despesa",
                    l.getCategoria(),
                    forma(l.getFormaPagamento()),
                    status(l.getStatus()),
                    parcela(l),
                    dinheiro(l.getValor()),
                    data(l.getDataPagamento()));
        }
        return comBom(sb);
    }

    byte[] csvEstoque(List<Produto> produtos) {
        StringBuilder sb = new StringBuilder();
        linha(sb, "Código", "Código de barras", "Produto", "Categoria", "Unidade", "Estoque", "Mínimo",
                "Preço de custo", "Preço de venda", "Valor em estoque", "Situação");
        for (Produto p : produtos) {
            linha(sb,
                    p.getCodigo(),
                    p.getCodigoBarras(),
                    p.getNome(),
                    p.getCategoria(),
                    p.getUnidadeMedida().name().toLowerCase(),
                    quantidade(p.getQuantidadeEstoque()),
                    quantidade(p.getEstoqueMinimo()),
                    dinheiro(p.getPrecoCusto()),
                    dinheiro(p.getPrecoVenda()),
                    dinheiro(p.getQuantidadeEstoque().multiply(p.getPrecoVenda())),
                    situacao(p));
        }
        return comBom(sb);
    }

    private static void linha(StringBuilder sb, String... campos) {
        for (int i = 0; i < campos.length; i++) {
            if (i > 0) {
                sb.append(';');
            }
            sb.append(escapar(campos[i]));
        }
        sb.append("\r\n");
    }

    static String escapar(String valor) {
        if (valor == null) {
            return "";
        }
        String v = valor;
        // Evita que o Excel interprete o texto como fórmula (CSV injection).
        if (!v.isEmpty() && "=+-@".indexOf(v.charAt(0)) >= 0 && !v.matches("-?\\d+(,\\d+)?")) {
            v = "'" + v;
        }
        if (v.contains(";") || v.contains("\"") || v.contains("\n") || v.contains("\r")) {
            return "\"" + v.replace("\"", "\"\"") + "\"";
        }
        return v;
    }

    private static byte[] comBom(StringBuilder sb) {
        byte[] texto = sb.toString().getBytes(StandardCharsets.UTF_8);
        byte[] resultado = new byte[BOM.length + texto.length];
        System.arraycopy(BOM, 0, resultado, 0, BOM.length);
        System.arraycopy(texto, 0, resultado, BOM.length, texto.length);
        return resultado;
    }

    /** Dinheiro no formato que o Excel em português entende: vírgula decimal, sem separador de milhar. */
    static String dinheiro(BigDecimal valor) {
        return valor == null ? "" : valor.setScale(2, RoundingMode.HALF_UP).toPlainString().replace('.', ',');
    }

    static String quantidade(BigDecimal valor) {
        return valor == null ? "" : valor.stripTrailingZeros().toPlainString().replace('.', ',');
    }

    // ------------------------------------------------------------------ PDF

    byte[] pdfFinanceiro(List<LancamentoFinanceiro> lancamentos, LocalDate de, LocalDate ate) {
        BigDecimal receitas = BigDecimal.ZERO;
        BigDecimal despesas = BigDecimal.ZERO;
        for (LancamentoFinanceiro l : lancamentos) {
            if (l.getStatus() == StatusLancamento.CANCELADO) {
                continue;
            }
            if (l.getTipo() == TipoLancamento.RECEITA) {
                receitas = receitas.add(l.getValor());
            } else {
                despesas = despesas.add(l.getValor());
            }
        }

        PdfPTable tabela = tabela(new float[]{1.2f, 3.2f, 1.6f, 1.2f, 1.1f, 1.4f},
                "Vencimento", "Descrição", "Categoria", "Status", "Parcela", "Valor");
        for (LancamentoFinanceiro l : lancamentos) {
            celula(tabela, data(l.getDataVencimento()), false);
            celula(tabela, l.getDescricao(), false);
            celula(tabela, l.getCategoria(), false);
            celula(tabela, status(l.getStatus()), false);
            celula(tabela, parcela(l), false);
            celula(tabela, (l.getTipo() == TipoLancamento.RECEITA ? "+ " : "- ") + NotificacaoService.moeda(l.getValor()), true);
        }

        String periodo = DATA.format(de) + " a " + DATA.format(ate);
        String resumo = "Receitas " + NotificacaoService.moeda(receitas) + "   ·   Despesas " + NotificacaoService.moeda(despesas)
                + "   ·   Saldo " + NotificacaoService.moeda(receitas.subtract(despesas));
        return pdf("Relatório financeiro", periodo + " · " + lancamentos.size() + " lançamentos", resumo, tabela,
                lancamentos.isEmpty() ? "Nenhum lançamento no período." : null);
    }

    byte[] pdfEstoque(List<Produto> produtos) {
        BigDecimal total = BigDecimal.ZERO;
        PdfPTable tabela = tabela(new float[]{1.2f, 3.2f, 1.6f, 1.3f, 1.3f, 1.5f},
                "Código", "Produto", "Categoria", "Estoque", "Preço", "Situação");
        for (Produto p : produtos) {
            if (Boolean.TRUE.equals(p.getAtivo())) {
                total = total.add(p.getQuantidadeEstoque().multiply(p.getPrecoVenda()));
            }
            String un = p.getUnidadeMedida().name().toLowerCase();
            celula(tabela, p.getCodigo(), false);
            celula(tabela, p.getNome(), false);
            celula(tabela, p.getCategoria(), false);
            celula(tabela, p.getQuantidadeEstoque().stripTrailingZeros().toPlainString() + " / "
                    + p.getEstoqueMinimo().stripTrailingZeros().toPlainString() + " " + un, true);
            celula(tabela, NotificacaoService.moeda(p.getPrecoVenda()), true);
            celula(tabela, situacao(p), false);
        }
        return pdf("Relatório de estoque", produtos.size() + " produtos · posição de " + DATA.format(LocalDate.now()),
                "Valor em estoque (preço de venda): " + NotificacaoService.moeda(total), tabela,
                produtos.isEmpty() ? "Nenhum produto cadastrado." : null);
    }

    private byte[] pdf(String titulo, String subtitulo, String resumo, PdfPTable tabela, String vazio) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
        try {
            PdfWriter.getInstance(doc, out);
            doc.addTitle("Prumo · " + titulo);
            doc.addCreator("Prumo");
            doc.open();

            doc.add(assinatura());

            Paragraph h1 = new Paragraph(titulo, new Font(Font.HELVETICA, 16, Font.BOLD, NAVY));
            h1.setSpacingBefore(14);
            doc.add(h1);
            doc.add(new Paragraph(subtitulo, new Font(Font.HELVETICA, 10, Font.NORMAL, MUTED)));
            Paragraph gerado = new Paragraph("Gerado em " + DATA_HORA.format(LocalDateTime.now()),
                    new Font(Font.HELVETICA, 9, Font.NORMAL, MUTED));
            gerado.setSpacingAfter(12);
            doc.add(gerado);

            if (vazio != null) {
                doc.add(new Paragraph(vazio, new Font(Font.HELVETICA, 11, Font.NORMAL, MUTED)));
            } else {
                doc.add(tabela);
            }

            Paragraph total = new Paragraph(resumo, new Font(Font.HELVETICA, 11, Font.BOLD, NAVY));
            total.setSpacingBefore(14);
            doc.add(total);
        } catch (DocumentException e) {
            throw new BusinessException("Não foi possível gerar o PDF");
        } finally {
            doc.close();
        }
        return out.toByteArray();
    }

    /** Símbolo do Prumo (PNG) + "prumo" em azul-marinho. */
    private Element assinatura() {
        PdfPTable t = new PdfPTable(new float[]{0.6f, 6f});
        t.setWidthPercentage(40);
        t.setHorizontalAlignment(Element.ALIGN_LEFT);
        try (InputStream in = getClass().getResourceAsStream("/pdf/prumo-icone.png")) {
            if (in != null) {
                Image icone = Image.getInstance(in.readAllBytes());
                icone.scaleToFit(26, 26);
                PdfPCell c = new PdfPCell(icone, false);
                c.setBorder(Rectangle.NO_BORDER);
                c.setVerticalAlignment(Element.ALIGN_MIDDLE);
                t.addCell(c);
            } else {
                t.addCell(semBorda(new PdfPCell(new Phrase(""))));
            }
        } catch (IOException | DocumentException e) {
            t.addCell(semBorda(new PdfPCell(new Phrase(""))));
        }
        PdfPCell nome = new PdfPCell(new Phrase(new Chunk("prumo", new Font(Font.HELVETICA, 20, Font.BOLD, NAVY))));
        nome.setVerticalAlignment(Element.ALIGN_MIDDLE);
        nome.setPaddingLeft(6);
        t.addCell(semBorda(nome));
        return t;
    }

    private static PdfPCell semBorda(PdfPCell c) {
        c.setBorder(Rectangle.NO_BORDER);
        return c;
    }

    private static PdfPTable tabela(float[] larguras, String... cabecalhos) {
        PdfPTable t = new PdfPTable(larguras);
        t.setWidthPercentage(100);
        t.setHeaderRows(1);
        Font f = new Font(Font.HELVETICA, 9, Font.BOLD, MUTED);
        for (int i = 0; i < cabecalhos.length; i++) {
            PdfPCell c = new PdfPCell(new Phrase(cabecalhos[i], f));
            c.setBackgroundColor(CABECALHO);
            c.setBorderColor(BORDA);
            c.setPadding(6);
            if (i == cabecalhos.length - 1 && ("Valor".equals(cabecalhos[i]))) {
                c.setHorizontalAlignment(Element.ALIGN_RIGHT);
            }
            t.addCell(c);
        }
        return t;
    }

    private static void celula(PdfPTable t, String texto, boolean direita) {
        PdfPCell c = new PdfPCell(new Phrase(texto == null ? "" : texto, new Font(Font.HELVETICA, 9, Font.NORMAL, NAVY)));
        c.setBorderColor(BORDA);
        c.setPadding(6);
        if (direita) {
            c.setHorizontalAlignment(Element.ALIGN_RIGHT);
        }
        t.addCell(c);
    }

    // ------------------------------------------------------------------ rótulos

    private static String data(LocalDate data) {
        return data == null ? "" : DATA.format(data);
    }

    private static String parcela(LancamentoFinanceiro l) {
        if (l.getParcelaNumero() == null) {
            return "";
        }
        return l.getParcelaNumero() + "/" + l.getParcelaTotal();
    }

    static String status(StatusLancamento status) {
        return switch (status) {
            case PENDENTE -> "Pendente";
            case PAGO -> "Pago";
            case CANCELADO -> "Cancelado";
            case VENCIDO -> "Vencido";
        };
    }

    static String forma(FormaPagamento forma) {
        if (forma == null) {
            return "";
        }
        return switch (forma) {
            case DINHEIRO -> "Dinheiro";
            case CARTAO_CREDITO -> "Cartão de crédito";
            case CARTAO_DEBITO -> "Cartão de débito";
            case PIX -> "Pix";
            case BOLETO -> "Boleto";
            case TRANSFERENCIA -> "Transferência";
        };
    }

    static String situacao(Produto p) {
        if (!Boolean.TRUE.equals(p.getAtivo())) {
            return "Inativo";
        }
        if (p.getQuantidadeEstoque().signum() == 0) {
            return "Sem estoque";
        }
        if (p.getQuantidadeEstoque().compareTo(p.getEstoqueMinimo()) <= 0) {
            return "Abaixo do mínimo";
        }
        return "Normal";
    }
}
