package com.empresa.sistema.service;

import com.empresa.sistema.dto.EscopoGrupo;
import com.empresa.sistema.dto.LancamentoRequest;
import com.empresa.sistema.dto.LancamentoResponse;
import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.dto.Repeticao;
import com.empresa.sistema.dto.ResumoFinanceiroResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.LancamentoFinanceiro;
import com.empresa.sistema.entity.Recorrencia;
import com.empresa.sistema.entity.StatusLancamento;
import com.empresa.sistema.entity.TipoLancamento;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.repository.LancamentoFinanceiroRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LancamentoFinanceiroService {

    static final String ENTIDADE = "LANCAMENTO";
    static final int MESES_RECORRENCIA = 12;
    private static final LocalDate DATA_MIN = LocalDate.of(1970, 1, 1);
    private static final LocalDate DATA_MAX = LocalDate.of(9999, 12, 31);

    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final AtividadeService atividadeService;
    private final UsuarioAtualService usuarioAtualService;

    public PageResponse<LancamentoResponse> search(String termo, String tipo, String status,
                                                   LocalDate inicio, LocalDate fim, Pageable pageable) {
        String termoFiltro = (termo == null || termo.isBlank()) ? "" : termo.trim();
        String tipoFiltro = (tipo == null || tipo.isBlank()) ? "" : tipo.trim().toUpperCase();
        String statusFiltro = (status == null || status.isBlank()) ? "" : status.trim().toUpperCase();
        boolean semPeriodo = inicio == null && fim == null;

        Page<LancamentoFinanceiro> page = lancamentoRepository.search(termoFiltro, tipoFiltro, statusFiltro,
                semPeriodo, inicio == null ? DATA_MIN : inicio, fim == null ? DATA_MAX : fim, pageable);
        return PageResponse.fromPage(page.map(LancamentoResponse::fromEntity));
    }

    public LancamentoResponse findById(Long id) {
        return LancamentoResponse.fromEntity(getLancamentoOrThrow(id));
    }

    /** Sem datas: totais gerais (comportamento original). Com datas: totais pelo vencimento no período. */
    public ResumoFinanceiroResponse resumo(LocalDate inicio, LocalDate fim) {
        BigDecimal totalReceitas;
        BigDecimal totalDespesas;
        if (inicio == null && fim == null) {
            totalReceitas = lancamentoRepository.sumReceitas();
            totalDespesas = lancamentoRepository.sumDespesas();
        } else {
            LocalDate de = inicio == null ? DATA_MIN : inicio;
            LocalDate ate = fim == null ? DATA_MAX : fim;
            totalReceitas = lancamentoRepository.sumPorTipoEntre(TipoLancamento.RECEITA, de, ate);
            totalDespesas = lancamentoRepository.sumPorTipoEntre(TipoLancamento.DESPESA, de, ate);
        }
        return ResumoFinanceiroResponse.builder()
                .totalReceitas(totalReceitas)
                .totalDespesas(totalDespesas)
                .saldo(totalReceitas.subtract(totalDespesas))
                .build();
    }

    /**
     * Cria um lançamento ou, com "Repetir", o grupo inteiro: PARCELADO divide o valor em N parcelas
     * mês a mês (os centavos que sobram vão para a primeira); MENSAL repete o valor por 12 meses.
     * Retorna o primeiro lançamento criado.
     */
    @Transactional
    public LancamentoResponse create(LancamentoRequest request) {
        Repeticao repeticao = request.getRepeticao() == null ? Repeticao.NAO_REPETE : request.getRepeticao();
        if (repeticao == Repeticao.NAO_REPETE) {
            LancamentoFinanceiro salvo = lancamentoRepository.save(novo(request, request.getValor()));
            atividadeService.registrar(AcaoAtividade.CRIAR, ENTIDADE, salvo.getId(), descreverCriacao(salvo));
            return LancamentoResponse.fromEntity(salvo);
        }

        if (request.getDataVencimento() == null) {
            throw new BusinessException("Informe a data de vencimento da primeira parcela");
        }

        int total;
        List<BigDecimal> valores;
        Recorrencia recorrencia;
        if (repeticao == Repeticao.PARCELADO) {
            Integer parcelas = request.getParcelas();
            if (parcelas == null || parcelas < 2 || parcelas > 48) {
                throw new BusinessException("Parcelado deve ter de 2 a 48 parcelas");
            }
            total = parcelas;
            valores = dividir(request.getValor(), total);
            recorrencia = Recorrencia.PARCELADO;
        } else {
            total = MESES_RECORRENCIA;
            valores = new ArrayList<>();
            for (int i = 0; i < total; i++) {
                valores.add(request.getValor());
            }
            recorrencia = Recorrencia.MENSAL;
        }

        String grupo = UUID.randomUUID().toString();
        List<LancamentoFinanceiro> lancamentos = new ArrayList<>();
        for (int i = 0; i < total; i++) {
            LancamentoFinanceiro l = novo(request, valores.get(i));
            l.setGrupoId(grupo);
            l.setParcelaNumero(i + 1);
            l.setParcelaTotal(total);
            l.setRecorrencia(recorrencia);
            l.setDataVencimento(request.getDataVencimento().plusMonths(i));
            if (i > 0) {
                // Só a primeira herda o status/pagamento informado; as demais começam pendentes.
                l.setStatus(StatusLancamento.PENDENTE);
                l.setDataPagamento(null);
            }
            lancamentos.add(l);
        }
        List<LancamentoFinanceiro> salvos = lancamentoRepository.saveAll(lancamentos);
        LancamentoFinanceiro primeiro = salvos.get(0);

        String detalhe = recorrencia == Recorrencia.PARCELADO ? total + " parcelas" : "mensal por 12 meses";
        atividadeService.registrar(AcaoAtividade.CRIAR, ENTIDADE, primeiro.getId(),
                "Lançamento criado (" + detalhe + ") · " + primeiro.getDescricao());
        return LancamentoResponse.fromEntity(primeiro);
    }

    @Transactional
    public LancamentoResponse update(Long id, LancamentoRequest request, EscopoGrupo escopo) {
        LancamentoFinanceiro lancamento = getLancamentoOrThrow(id);

        lancamento.setDescricao(request.getDescricao());
        lancamento.setTipo(request.getTipo());
        lancamento.setCategoria(request.getCategoria());
        lancamento.setValor(request.getValor());
        lancamento.setFormaPagamento(request.getFormaPagamento());
        if (request.getStatus() != null) {
            lancamento.setStatus(request.getStatus());
        }
        lancamento.setDataVencimento(request.getDataVencimento());
        lancamento.setDataPagamento(request.getDataPagamento());
        lancamento.setObservacoes(request.getObservacoes());
        LancamentoFinanceiro salvo = lancamentoRepository.save(lancamento);

        // Nos outros itens do grupo vão os dados comuns; datas e status de cada parcela ficam como estão.
        List<LancamentoFinanceiro> outros = outrosDoGrupo(lancamento, escopo);
        for (LancamentoFinanceiro outro : outros) {
            outro.setDescricao(request.getDescricao());
            outro.setTipo(request.getTipo());
            outro.setCategoria(request.getCategoria());
            outro.setValor(request.getValor());
            outro.setFormaPagamento(request.getFormaPagamento());
            outro.setObservacoes(request.getObservacoes());
        }
        lancamentoRepository.saveAll(outros);

        String sufixo = outros.isEmpty() ? "" : " (+" + outros.size() + " do grupo)";
        atividadeService.registrar(AcaoAtividade.EDITAR, ENTIDADE, salvo.getId(),
                "Lançamento editado" + sufixo + " · " + salvo.getDescricao());
        return LancamentoResponse.fromEntity(salvo);
    }

    @Transactional
    public LancamentoResponse pagar(Long id) {
        LancamentoFinanceiro lancamento = getLancamentoOrThrow(id);
        if (lancamento.getStatus() == StatusLancamento.CANCELADO) {
            throw new BusinessException("Lançamento cancelado não pode ser marcado como pago");
        }
        if (lancamento.getStatus() == StatusLancamento.PAGO) {
            return LancamentoResponse.fromEntity(lancamento);
        }
        lancamento.setStatus(StatusLancamento.PAGO);
        lancamento.setDataPagamento(LocalDate.now());
        LancamentoFinanceiro salvo = lancamentoRepository.save(lancamento);
        atividadeService.registrar(AcaoAtividade.PAGAR, ENTIDADE, salvo.getId(),
                salvo.getDescricao() + " marcada como paga");
        return LancamentoResponse.fromEntity(salvo);
    }

    @Transactional
    public void delete(Long id, EscopoGrupo escopo) {
        LancamentoFinanceiro lancamento = getLancamentoOrThrow(id);
        List<LancamentoFinanceiro> alvos = new ArrayList<>();
        alvos.add(lancamento);
        alvos.addAll(outrosDoGrupo(lancamento, escopo));

        if (!usuarioAtualService.isAdmin()
                && alvos.stream().anyMatch(l -> l.getStatus() == StatusLancamento.PAGO)) {
            throw new AccessDeniedException("Operador não pode excluir lançamentos pagos");
        }

        lancamentoRepository.deleteAll(alvos);
        String sufixo = alvos.size() > 1 ? " (" + alvos.size() + " itens do grupo)" : "";
        atividadeService.registrar(AcaoAtividade.EXCLUIR, ENTIDADE, id,
                "Lançamento excluído" + sufixo + " · " + lancamento.getDescricao());
    }

    /** Marca como VENCIDO o que está PENDENTE com vencimento antes de hoje. Retorna quantos mudaram. */
    @Transactional
    public int marcarVencidos(LocalDate hoje) {
        return lancamentoRepository.marcarVencidos(hoje);
    }

    private List<LancamentoFinanceiro> outrosDoGrupo(LancamentoFinanceiro base, EscopoGrupo escopo) {
        if (base.getGrupoId() == null || escopo == null || escopo == EscopoGrupo.ESTE) {
            return List.of();
        }
        int numero = base.getParcelaNumero() == null ? 0 : base.getParcelaNumero();
        return lancamentoRepository.findByGrupoIdOrderByParcelaNumeroAsc(base.getGrupoId()).stream()
                .filter(l -> !l.getId().equals(base.getId()))
                .filter(l -> escopo == EscopoGrupo.TODOS
                        || (l.getParcelaNumero() != null && l.getParcelaNumero() > numero))
                .toList();
    }

    private LancamentoFinanceiro novo(LancamentoRequest request, BigDecimal valor) {
        return LancamentoFinanceiro.builder()
                .descricao(request.getDescricao())
                .tipo(request.getTipo())
                .categoria(request.getCategoria())
                .valor(valor)
                .formaPagamento(request.getFormaPagamento())
                .status(request.getStatus() == null ? StatusLancamento.PENDENTE : request.getStatus())
                .dataVencimento(request.getDataVencimento())
                .dataPagamento(request.getDataPagamento())
                .observacoes(request.getObservacoes())
                .build();
    }

    /** Divide em N partes de centavos inteiros; o resto vai para a primeira parcela. */
    static List<BigDecimal> dividir(BigDecimal total, int partes) {
        BigDecimal parcela = total.divide(BigDecimal.valueOf(partes), 2, RoundingMode.DOWN);
        BigDecimal resto = total.subtract(parcela.multiply(BigDecimal.valueOf(partes)));
        List<BigDecimal> valores = new ArrayList<>();
        for (int i = 0; i < partes; i++) {
            valores.add(i == 0 ? parcela.add(resto) : parcela);
        }
        return valores;
    }

    private static String descreverCriacao(LancamentoFinanceiro l) {
        return (l.getTipo() == TipoLancamento.RECEITA ? "Receita" : "Despesa") + " criada · " + l.getDescricao();
    }

    private LancamentoFinanceiro getLancamentoOrThrow(Long id) {
        return lancamentoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lançamento não encontrado com id " + id));
    }
}
