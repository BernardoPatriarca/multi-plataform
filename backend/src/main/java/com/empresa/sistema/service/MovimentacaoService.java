package com.empresa.sistema.service;

import com.empresa.sistema.dto.MovimentacaoRequest;
import com.empresa.sistema.dto.MovimentacaoResponse;
import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.MovimentacaoEstoque;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.repository.MovimentacaoEstoqueRepository;
import com.empresa.sistema.repository.ProdutoRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

/** Único caminho que altera a quantidade em estoque de um produto. */
@Service
@RequiredArgsConstructor
public class MovimentacaoService {

    private final MovimentacaoEstoqueRepository movimentacaoRepository;
    private final ProdutoRepository produtoRepository;
    private final AtividadeService atividadeService;
    private final UsuarioAtualService usuarioAtualService;

    @Transactional
    public MovimentacaoResponse registrar(MovimentacaoRequest request) {
        if (request.getTipo() == TipoMovimentacao.AJUSTE && !usuarioAtualService.isAdmin()) {
            throw new AccessDeniedException("Só administradores fazem ajuste de inventário");
        }

        // Trava a linha do produto: duas saídas simultâneas não podem deixar o estoque negativo.
        Produto produto = produtoRepository.findByIdForUpdate(request.getProdutoId())
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com id " + request.getProdutoId()));

        MovimentacaoEstoque movimentacao = movimentar(produto, request.getTipo(), request.getQuantidade(),
                request.getMotivo(), request.getObservacao());

        atividadeService.registrar(AcaoAtividade.MOVIMENTAR, "PRODUTO", produto.getId(), descreverAtividade(movimentacao));
        return MovimentacaoResponse.fromEntity(movimentacao);
    }

    /**
     * Aplica a movimentação no produto e grava o histórico. Usado também pelo cadastro
     * de produto (estoque inicial), que já roda dentro de uma transação.
     */
    @Transactional
    public MovimentacaoEstoque movimentar(Produto produto, TipoMovimentacao tipo, BigDecimal quantidade,
                                          MotivoMovimentacao motivo, String observacao) {
        if (quantidade == null || quantidade.signum() < 0) {
            throw new BusinessException("Quantidade não pode ser negativa");
        }
        if (tipo != TipoMovimentacao.AJUSTE && quantidade.signum() == 0) {
            throw new BusinessException("Informe uma quantidade maior que zero");
        }

        BigDecimal anterior = produto.getQuantidadeEstoque();
        BigDecimal posterior = switch (tipo) {
            case ENTRADA -> anterior.add(quantidade);
            case SAIDA -> anterior.subtract(quantidade);
            case AJUSTE -> quantidade;
        };

        if (posterior.signum() < 0) {
            throw new BusinessException("Saída maior que o estoque disponível ("
                    + anterior.stripTrailingZeros().toPlainString() + " " + produto.getUnidadeMedida().name().toLowerCase() + ")");
        }
        if (tipo == TipoMovimentacao.AJUSTE && posterior.compareTo(anterior) == 0) {
            throw new BusinessException("A contagem é igual ao estoque atual; nada a ajustar");
        }

        produto.setQuantidadeEstoque(posterior);
        produtoRepository.save(produto);

        Optional<Usuario> usuario = usuarioAtualService.usuario();
        MovimentacaoEstoque movimentacao = MovimentacaoEstoque.builder()
                .produto(produto)
                .tipo(tipo)
                .quantidade(posterior.subtract(anterior).abs())
                .saldoAnterior(anterior)
                .saldoPosterior(posterior)
                .motivo(tipo == TipoMovimentacao.AJUSTE ? MotivoMovimentacao.INVENTARIO : motivo)
                .observacao(observacao == null || observacao.isBlank() ? null : observacao.trim())
                .usuarioId(usuario.map(Usuario::getId).orElse(null))
                .usuarioNome(usuario.map(Usuario::getNome).orElse(null))
                .build();
        return movimentacaoRepository.save(movimentacao);
    }

    public PageResponse<MovimentacaoResponse> search(Long produtoId, String tipo, String termo,
                                                     LocalDate inicio, LocalDate fim, Pageable pageable) {
        return PageResponse.fromPage(movimentacaoRepository.search(
                produtoId == null ? 0L : produtoId,
                tipo == null || tipo.isBlank() ? "" : tipo.trim().toUpperCase(),
                termo == null || termo.isBlank() ? "" : termo.trim(),
                inicio == null ? AtividadeService.INICIO_SEM_FILTRO : inicio.atStartOfDay(),
                fim == null ? AtividadeService.FIM_SEM_FILTRO : fim.plusDays(1).atStartOfDay(),
                pageable
        ).map(MovimentacaoResponse::fromEntity));
    }

    static String descreverAtividade(MovimentacaoEstoque m) {
        String un = m.getProduto().getUnidadeMedida().name().toLowerCase();
        String qtd = m.getQuantidade().stripTrailingZeros().toPlainString();
        String nome = m.getProduto().getNome();
        return switch (m.getTipo()) {
            case ENTRADA -> "Entrada de " + qtd + " " + un + " · " + nome;
            case SAIDA -> "Saída de " + qtd + " " + un + " · " + nome;
            case AJUSTE -> "Ajuste de inventário (" + m.getSaldoPosterior().stripTrailingZeros().toPlainString()
                    + " " + un + ") · " + nome;
        };
    }
}
