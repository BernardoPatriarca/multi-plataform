package com.empresa.sistema.config;

import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Atividade;
import com.empresa.sistema.entity.FormaPagamento;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.MovimentacaoEstoque;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.Recorrencia;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.entity.UnidadeMedida;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.repository.AtividadeRepository;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.repository.MovimentacaoEstoqueRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import com.empresa.sistema.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.UUID;

/**
 * Carga de dados de demonstração: produtos, movimentações, lançamentos dos últimos meses
 * e atividade recente, com datas relativas a hoje para o painel sempre parecer atual.
 *
 * Liga com DEMO_DATA=true e só roda se ainda não houver nenhum produto cadastrado
 * (não mexe em base que já tem dados). Não cria usuários: os registros ficam no nome
 * do primeiro usuário cadastrado.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataLoader {

    private final ProdutoRepository produtoRepository;
    private final MovimentacaoEstoqueRepository movimentacaoRepository;
    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final AtividadeRepository atividadeRepository;
    private final UsuarioRepository usuarioRepository;

    /** Semente fixa: a mesma carga gera sempre os mesmos números. */
    private final Random random = new Random(2026);

    private record ProdutoDemo(String nome, String codigo, String barras, String categoria, UnidadeMedida un,
                               String custo, String venda, int estoque, int minimo, String fornecedor, String local) {
    }

    private static final List<ProdutoDemo> PRODUTOS = List.of(
            new ProdutoDemo("Café torrado 500 g", "CAF-500", "7891234567895", "Mercearia", UnidadeMedida.UN, "13.58", "21.90", 8, 20, "Distribuidora Sul", "Prateleira B2"),
            new ProdutoDemo("Açúcar cristal 1 kg", "ACU-001", "7891000100103", "Mercearia", UnidadeMedida.UN, "3.62", "5.49", 5, 30, "Distribuidora Sul", "Prateleira B1"),
            new ProdutoDemo("Arroz tipo 1 5 kg", "ARR-005", "7896006711155", "Mercearia", UnidadeMedida.UN, "19.80", "27.50", 34, 15, "Atacado Bom Preço", "Prateleira A1"),
            new ProdutoDemo("Feijão carioca 1 kg", "FEI-001", "7896006751014", "Mercearia", UnidadeMedida.UN, "5.90", "8.79", 42, 20, "Atacado Bom Preço", "Prateleira A2"),
            new ProdutoDemo("Óleo de soja 900 ml", "OLE-900", "7891107101621", "Mercearia", UnidadeMedida.UN, "4.95", "7.29", 22, 18, "Atacado Bom Preço", "Prateleira A3"),
            new ProdutoDemo("Macarrão espaguete 500 g", "MAC-500", "7896022204013", "Mercearia", UnidadeMedida.UN, "2.80", "4.49", 60, 25, "Distribuidora Sul", "Prateleira A4"),
            new ProdutoDemo("Leite integral 1 L", "LEI-001", "7891025101015", "Laticínios", UnidadeMedida.UN, "4.10", "5.99", 96, 40, "Laticínios Serra", "Câmara fria"),
            new ProdutoDemo("Queijo muçarela", "QUE-MUC", "2000000000107", "Laticínios", UnidadeMedida.KG, "32.00", "49.90", 6, 4, "Laticínios Serra", "Câmara fria"),
            new ProdutoDemo("Iogurte natural 170 g", "IOG-170", "7891025115012", "Laticínios", UnidadeMedida.UN, "1.90", "3.29", 3, 12, "Laticínios Serra", "Geladeira 2"),
            new ProdutoDemo("Detergente 500 ml", "DET-500", "7891024134702", "Limpeza", UnidadeMedida.UN, "1.65", "2.79", 61, 24, "Limpa Tudo", "Prateleira C1"),
            new ProdutoDemo("Papel toalha 2 rolos", "PAP-002", "7896110005140", "Limpeza", UnidadeMedida.PCT, "4.30", "7.49", 0, 10, "Limpa Tudo", "Prateleira C2"),
            new ProdutoDemo("Sabão em pó 1 kg", "SAB-001", "7891150064171", "Limpeza", UnidadeMedida.UN, "8.90", "13.99", 14, 8, "Limpa Tudo", "Prateleira C3"),
            new ProdutoDemo("Água mineral 1,5 L", "AGU-150", "7896065200017", "Bebidas", UnidadeMedida.UN, "1.20", "2.49", 120, 48, "Bebidas Rio", "Depósito"),
            new ProdutoDemo("Refrigerante cola 2 L", "REF-200", "7894900011517", "Bebidas", UnidadeMedida.UN, "6.40", "9.99", 18, 24, "Bebidas Rio", "Depósito"),
            new ProdutoDemo("Suco de uva 1 L", "SUC-UVA", "7896000560018", "Bebidas", UnidadeMedida.UN, "7.10", "11.50", 26, 12, "Bebidas Rio", "Depósito"),
            new ProdutoDemo("Banana prata", "BAN-KG", "2000000000206", "Hortifrúti", UnidadeMedida.KG, "3.20", "5.99", 15, 10, "Ceasa", "Bancada"),
            new ProdutoDemo("Tomate", "TOM-KG", "2000000000305", "Hortifrúti", UnidadeMedida.KG, "4.50", "7.99", 9, 8, "Ceasa", "Bancada"),
            new ProdutoDemo("Ovos brancos dúzia", "OVO-DZ", "7896048200011", "Hortifrúti", UnidadeMedida.DZ, "8.20", "12.90", 20, 10, "Granja Feliz", "Bancada")
    );

    @Order(10)
    @Transactional
    @EventListener(ApplicationReadyEvent.class)
    public void carregar() {
        if (produtoRepository.count() > 0) {
            log.info("DEMO_DATA=true, mas já existem produtos: carga de demonstração ignorada.");
            return;
        }

        Usuario usuario = usuarioRepository.findAll(Sort.by("id")).stream().findFirst().orElse(null);
        Long usuarioId = usuario == null ? null : usuario.getId();
        String nome = usuario == null ? "Sistema" : usuario.getNome();
        LocalDate hoje = LocalDate.now();

        List<Produto> produtos = carregarProdutos(hoje, usuarioId, nome);
        List<LancamentoFinanceiro> lancamentos = carregarLancamentos(hoje);
        carregarAtividades(produtos, lancamentos, usuarioId, nome);

        log.info("Carga de demonstração: {} produtos e {} lançamentos cadastrados.", produtos.size(), lancamentos.size());
    }

    // ------------------------------------------------------------------ estoque

    private List<Produto> carregarProdutos(LocalDate hoje, Long usuarioId, String usuarioNome) {
        List<Produto> produtos = new ArrayList<>();
        for (int i = 0; i < PRODUTOS.size(); i++) {
            ProdutoDemo d = PRODUTOS.get(i);
            Produto p = produtoRepository.save(Produto.builder()
                    .nome(d.nome()).codigo(d.codigo()).codigoBarras(d.barras()).categoria(d.categoria())
                    .unidadeMedida(d.un()).precoCusto(new BigDecimal(d.custo())).precoVenda(new BigDecimal(d.venda()))
                    .quantidadeEstoque(BigDecimal.ZERO).estoqueMinimo(BigDecimal.valueOf(d.minimo()))
                    .fornecedor(d.fornecedor()).localizacao(d.local()).ativo(true)
                    .build());

            // Histórico: compra há ~40 dias, algumas vendas e (às vezes) perda ou inventário,
            // terminando exatamente no estoque desejado.
            BigDecimal alvo = BigDecimal.valueOf(d.estoque());
            BigDecimal vendas = BigDecimal.valueOf(Math.max(6, d.minimo()) + random.nextInt(20));
            BigDecimal compra = alvo.add(vendas);
            BigDecimal saldo = BigDecimal.ZERO;

            saldo = mov(p, TipoMovimentacao.ENTRADA, MotivoMovimentacao.COMPRA, compra, saldo,
                    hoje.minusDays(40 + i).atTime(9, 10), d.fornecedor(), usuarioId, usuarioNome);

            int partes = 3;
            BigDecimal parte = vendas.divide(BigDecimal.valueOf(partes), 0, RoundingMode.DOWN);
            for (int k = 0; k < partes; k++) {
                BigDecimal q = k == partes - 1 ? vendas.subtract(parte.multiply(BigDecimal.valueOf(partes - 1))) : parte;
                if (q.signum() > 0) {
                    saldo = mov(p, TipoMovimentacao.SAIDA, MotivoMovimentacao.VENDA, q, saldo,
                            hoje.minusDays(30 - k * 9L - (i % 4)).atTime(15, 20 + k), "Balcão", usuarioId, usuarioNome);
                }
            }
            p.setQuantidadeEstoque(saldo);
            produtos.add(produtoRepository.save(p));
        }

        // Últimos dias, para o histórico do produto e a atividade recente ficarem vivos.
        Produto cafe = produtos.get(0);
        Produto leite = produtos.get(6);
        Produto iogurte = produtos.get(8);
        cafe.setQuantidadeEstoque(mov(cafe, TipoMovimentacao.AJUSTE, MotivoMovimentacao.INVENTARIO, null,
                cafe.getQuantidadeEstoque(), hoje.minusDays(5).atTime(18, 0), "Contagem", usuarioId, usuarioNome, -2));
        cafe.setQuantidadeEstoque(mov(cafe, TipoMovimentacao.ENTRADA, MotivoMovimentacao.COMPRA, BigDecimal.valueOf(48),
                cafe.getQuantidadeEstoque(), LocalDateTime.now().minusMinutes(12), "Distribuidora Sul", usuarioId, usuarioNome));
        cafe.setQuantidadeEstoque(mov(cafe, TipoMovimentacao.SAIDA, MotivoMovimentacao.VENDA, BigDecimal.valueOf(46),
                cafe.getQuantidadeEstoque(), LocalDateTime.now().minusMinutes(5), "Balcão", usuarioId, usuarioNome));
        leite.setQuantidadeEstoque(mov(leite, TipoMovimentacao.SAIDA, MotivoMovimentacao.VENDA, BigDecimal.valueOf(12),
                leite.getQuantidadeEstoque(), LocalDateTime.now().minusHours(3), "Balcão", usuarioId, usuarioNome));
        leite.setQuantidadeEstoque(mov(leite, TipoMovimentacao.ENTRADA, MotivoMovimentacao.COMPRA, BigDecimal.valueOf(12),
                leite.getQuantidadeEstoque(), LocalDateTime.now().minusHours(2), "Laticínios Serra", usuarioId, usuarioNome));
        iogurte.setQuantidadeEstoque(mov(iogurte, TipoMovimentacao.SAIDA, MotivoMovimentacao.PERDA, BigDecimal.ONE,
                iogurte.getQuantidadeEstoque(), hoje.minusDays(1).atTime(8, 30), "Vencido na geladeira", usuarioId, usuarioNome));
        iogurte.setQuantidadeEstoque(mov(iogurte, TipoMovimentacao.ENTRADA, MotivoMovimentacao.DEVOLUCAO, BigDecimal.ONE,
                iogurte.getQuantidadeEstoque(), hoje.minusDays(1).atTime(10, 0), "Cliente devolveu", usuarioId, usuarioNome));
        produtoRepository.saveAll(List.of(cafe, leite, iogurte));

        // Um produto inativo para o filtro "Inativos".
        Produto inativo = produtoRepository.save(Produto.builder()
                .nome("Biscoito recheado 140 g").codigo("BIS-140").codigoBarras("7896058200018").categoria("Mercearia")
                .unidadeMedida(UnidadeMedida.UN).precoCusto(new BigDecimal("1.80")).precoVenda(new BigDecimal("2.99"))
                .quantidadeEstoque(BigDecimal.ZERO).estoqueMinimo(BigDecimal.ZERO).fornecedor("Distribuidora Sul")
                .localizacao("Prateleira A5").ativo(false).build());
        produtos.add(inativo);
        return produtos;
    }

    private BigDecimal mov(Produto p, TipoMovimentacao tipo, MotivoMovimentacao motivo, BigDecimal quantidade,
                           BigDecimal saldo, LocalDateTime data, String obs, Long usuarioId, String usuarioNome) {
        return mov(p, tipo, motivo, quantidade, saldo, data, obs, usuarioId, usuarioNome, 0);
    }

    private BigDecimal mov(Produto p, TipoMovimentacao tipo, MotivoMovimentacao motivo, BigDecimal quantidade,
                           BigDecimal saldo, LocalDateTime data, String obs, Long usuarioId, String usuarioNome,
                           int deltaAjuste) {
        BigDecimal posterior = switch (tipo) {
            case ENTRADA -> saldo.add(quantidade);
            case SAIDA -> saldo.subtract(quantidade);
            case AJUSTE -> saldo.add(BigDecimal.valueOf(deltaAjuste)).max(BigDecimal.ZERO);
        };
        movimentacaoRepository.save(MovimentacaoEstoque.builder()
                .produto(p).tipo(tipo).motivo(motivo)
                .quantidade(posterior.subtract(saldo).abs())
                .saldoAnterior(saldo).saldoPosterior(posterior)
                .observacao(obs).usuarioId(usuarioId).usuarioNome(usuarioNome).data(data)
                .build());
        return posterior;
    }

    // ------------------------------------------------------------------ financeiro

    private List<LancamentoFinanceiro> carregarLancamentos(LocalDate hoje) {
        List<LancamentoFinanceiro> todos = new ArrayList<>();
        YearMonth mesAtual = YearMonth.from(hoje);

        for (int m = 5; m >= 0; m--) {
            YearMonth mes = mesAtual.minusMonths(m);
            // Vendas semanais no Pix e no cartão.
            for (int semana = 0; semana < 4; semana++) {
                LocalDate dia = mes.atDay(Math.min(3 + semana * 7, mes.lengthOfMonth()));
                BigDecimal venda = BigDecimal.valueOf(5200 + random.nextInt(2600) + (5 - m) * 180L, 0)
                        .add(BigDecimal.valueOf(random.nextInt(100), 2));
                FormaPagamento forma = semana % 2 == 0 ? FormaPagamento.PIX : FormaPagamento.CARTAO_DEBITO;
                todos.add(lanc("Venda balcão · semana " + (semana + 1), TipoLancamento.RECEITA, "Vendas", venda,
                        forma, dia, hoje));
            }
            if (m % 2 == 0) {
                todos.add(lanc("Serviço de entrega · Mercado Bom Preço", TipoLancamento.RECEITA, "Serviços",
                        new BigDecimal("1250.00"), FormaPagamento.PIX, mes.atDay(12), hoje));
            }

            todos.add(lanc("Aluguel da loja", TipoLancamento.DESPESA, "Fixas", new BigDecimal("1800.00"),
                    FormaPagamento.TRANSFERENCIA, mes.atDay(10), hoje));
            todos.add(lanc("Salários", TipoLancamento.DESPESA, "Pessoal", new BigDecimal("6400.00"),
                    FormaPagamento.TRANSFERENCIA, mes.atDay(5), hoje));
            todos.add(lanc("Internet e telefone", TipoLancamento.DESPESA, "Fixas", new BigDecimal("189.90"),
                    FormaPagamento.BOLETO, mes.atDay(18), hoje));
            todos.add(lanc("Reposição hortifrúti", TipoLancamento.DESPESA, "Mercadorias",
                    BigDecimal.valueOf(280 + random.nextInt(120)).add(new BigDecimal("0.40")), FormaPagamento.DINHEIRO,
                    mes.atDay(Math.min(15, mes.lengthOfMonth())), hoje));
            todos.add(lanc("Compra de mercadorias · Atacado Bom Preço", TipoLancamento.DESPESA, "Mercadorias",
                    BigDecimal.valueOf(5200 + random.nextInt(3000)).add(new BigDecimal("0.75")), FormaPagamento.BOLETO,
                    mes.atDay(Math.min(22, mes.lengthOfMonth())), hoje));
        }

        LancamentoFinanceiro cancelado = lanc("Assinatura de software (cancelada)", TipoLancamento.DESPESA, "Fixas",
                new BigDecimal("99.90"), FormaPagamento.CARTAO_CREDITO, hoje.plusDays(3), hoje);
        cancelado.setStatus(StatusLancamento.CANCELADO);
        cancelado.setDataPagamento(null);
        todos.add(cancelado);

        // Energia elétrica: mensal fixo começando no mês atual.
        String grupoEnergia = UUID.randomUUID().toString();
        for (int i = 0; i < 12; i++) {
            LancamentoFinanceiro l = lanc("Energia elétrica", TipoLancamento.DESPESA, "Fixas",
                    new BigDecimal("412.37"), FormaPagamento.BOLETO, mesAtual.atDay(20).plusMonths(i), hoje);
            l.setGrupoId(grupoEnergia);
            l.setParcelaNumero(i + 1);
            l.setParcelaTotal(12);
            l.setRecorrencia(Recorrencia.MENSAL);
            todos.add(l);
        }

        // Distribuidora Sul parcelada em 3x: 1ª paga, 2ª vence amanhã, 3ª no mês que vem.
        String grupoDistribuidora = UUID.randomUUID().toString();
        LocalDate segunda = hoje.plusDays(1);
        LocalDate[] datas = {segunda.minusMonths(1), segunda, segunda.plusMonths(1)};
        for (int i = 0; i < 3; i++) {
            LancamentoFinanceiro l = lanc("Distribuidora Sul", TipoLancamento.DESPESA, "Mercadorias",
                    new BigDecimal("2150.00"), FormaPagamento.BOLETO, datas[i], hoje);
            l.setGrupoId(grupoDistribuidora);
            l.setParcelaNumero(i + 1);
            l.setParcelaTotal(3);
            l.setRecorrencia(Recorrencia.PARCELADO);
            todos.add(l);
        }

        // Contas para o "Precisa de atenção".
        LancamentoFinanceiro atrasada = lanc("Manutenção da câmara fria", TipoLancamento.DESPESA, "Manutenção",
                new BigDecimal("640.00"), FormaPagamento.PIX, hoje.minusDays(4), hoje);
        atrasada.setStatus(StatusLancamento.VENCIDO);
        atrasada.setDataPagamento(null);
        todos.add(atrasada);

        LancamentoFinanceiro hojeVenda = lanc("Venda balcão", TipoLancamento.RECEITA, "Vendas",
                new BigDecimal("4380.00"), FormaPagamento.PIX, hoje, hoje);
        hojeVenda.setStatus(StatusLancamento.PAGO);
        hojeVenda.setDataPagamento(hoje);
        todos.add(hojeVenda);

        return lancamentoRepository.saveAll(todos);
    }

    /** Antes de hoje fica pago (menos o aluguel do mês, que vira vencido); daqui para frente, pendente. */
    private LancamentoFinanceiro lanc(String descricao, TipoLancamento tipo, String categoria, BigDecimal valor,
                                      FormaPagamento forma, LocalDate vencimento, LocalDate hoje) {
        boolean passado = vencimento.isBefore(hoje);
        boolean aluguelAtrasado = descricao.equals("Aluguel da loja") && YearMonth.from(vencimento).equals(YearMonth.from(hoje))
                && passado;
        StatusLancamento status = !passado ? StatusLancamento.PENDENTE
                : aluguelAtrasado ? StatusLancamento.VENCIDO : StatusLancamento.PAGO;
        return LancamentoFinanceiro.builder()
                .descricao(descricao).tipo(tipo).categoria(categoria).valor(valor).formaPagamento(forma)
                .status(status).dataVencimento(vencimento)
                .dataPagamento(status == StatusLancamento.PAGO ? vencimento : null)
                .build();
    }

    // ------------------------------------------------------------------ atividade

    private void carregarAtividades(List<Produto> produtos, List<LancamentoFinanceiro> lancamentos,
                                    Long usuarioId, String nome) {
        LocalDateTime agora = LocalDateTime.now();
        Produto cafe = produtos.get(0);
        Produto leite = produtos.get(6);
        LancamentoFinanceiro vendaHoje = lancamentos.stream()
                .filter(l -> l.getDescricao().equals("Venda balcão")).findFirst().orElse(lancamentos.get(0));

        List<Atividade> atividades = List.of(
                atividade(AcaoAtividade.CRIAR, "PRODUTO", produtos.get(17).getId(), "Produto cadastrado · " + produtos.get(17).getNome(), agora.minusDays(2), usuarioId, nome),
                atividade(AcaoAtividade.MOVIMENTAR, "PRODUTO", produtos.get(8).getId(), "Saída de 1 un · " + produtos.get(8).getNome(), agora.minusDays(1), usuarioId, nome),
                atividade(AcaoAtividade.EDITAR, "PRODUTO", leite.getId(), "Produto editado · " + leite.getNome(), agora.minusHours(5), usuarioId, nome),
                atividade(AcaoAtividade.MOVIMENTAR, "PRODUTO", leite.getId(), "Saída de 12 un · " + leite.getNome(), agora.minusHours(3), usuarioId, nome),
                atividade(AcaoAtividade.PAGAR, "LANCAMENTO", vendaHoje.getId(), "Venda balcão marcada como paga", agora.minusHours(1), usuarioId, nome),
                atividade(AcaoAtividade.MOVIMENTAR, "PRODUTO", cafe.getId(), "Entrada de 48 un · " + cafe.getNome(), agora.minusMinutes(12), usuarioId, nome)
        );
        atividadeRepository.saveAll(atividades);
    }

    private static Atividade atividade(AcaoAtividade acao, String entidade, Long id, String descricao,
                                       LocalDateTime data, Long usuarioId, String nome) {
        return Atividade.builder().acao(acao).entidade(entidade).entidadeId(id).descricao(descricao)
                .data(data).usuarioId(usuarioId).usuarioNome(nome).build();
    }
}
