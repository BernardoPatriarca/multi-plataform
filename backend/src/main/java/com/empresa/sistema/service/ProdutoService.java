package com.empresa.sistema.service;

import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.dto.ProdutoContagemResponse;
import com.empresa.sistema.dto.ProdutoRequest;
import com.empresa.sistema.dto.ProdutoResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.MotivoMovimentacao;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.entity.TipoMovimentacao;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.repository.ProdutoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProdutoService {

    static final String ENTIDADE = "PRODUTO";
    private static final Set<String> SITUACOES = Set.of("ABAIXO_MINIMO", "SEM_ESTOQUE", "INATIVOS");

    private final ProdutoRepository produtoRepository;
    private final MovimentacaoService movimentacaoService;
    private final AtividadeService atividadeService;
    private final ProdutoFotoService produtoFotoService;

    public PageResponse<ProdutoResponse> search(String termo, String categoria, String situacao, Pageable pageable) {
        String termoFiltro = (termo == null || termo.isBlank()) ? "" : termo.trim();
        String categoriaFiltro = (categoria == null || categoria.isBlank()) ? "" : categoria.trim();
        String situacaoFiltro = (situacao == null || situacao.isBlank()) ? "" : situacao.trim().toUpperCase();
        if (!situacaoFiltro.isEmpty() && !SITUACOES.contains(situacaoFiltro)) {
            situacaoFiltro = "";
        }

        Page<Produto> page = produtoRepository.search(termoFiltro, categoriaFiltro, situacaoFiltro, pageable);
        Page<ProdutoResponse> responsePage = page.map(ProdutoResponse::fromEntity);
        return PageResponse.fromPage(responsePage);
    }

    public ProdutoResponse findById(Long id) {
        return ProdutoResponse.fromEntity(getProdutoOrThrow(id));
    }

    /** Produto pelo código lido no leitor (código de barras ou código interno). */
    public Optional<ProdutoResponse> findByCodigoLido(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return Optional.empty();
        }
        return produtoRepository.findByCodigoLido(codigo.trim(), PageRequest.of(0, 1)).stream()
                .findFirst()
                .map(ProdutoResponse::fromEntity);
    }

    public ProdutoContagemResponse contagem() {
        return ProdutoContagemResponse.builder()
                .todos(produtoRepository.count())
                .abaixoMinimo(produtoRepository.countEstoqueBaixo())
                .semEstoque(produtoRepository.countSemEstoque())
                .inativos(produtoRepository.countByAtivoFalse())
                .build();
    }

    public List<String> categorias() {
        return produtoRepository.findCategorias();
    }

    @Transactional
    public ProdutoResponse create(ProdutoRequest request) {
        if (produtoRepository.existsByCodigo(request.getCodigo())) {
            throw new BusinessException("Já existe um produto cadastrado com este código");
        }

        Produto produto = Produto.builder()
                .nome(request.getNome())
                .codigo(request.getCodigo())
                .codigoBarras(vazioParaNulo(request.getCodigoBarras()))
                .categoria(request.getCategoria())
                .descricao(request.getDescricao())
                .unidadeMedida(request.getUnidadeMedida())
                .precoCusto(request.getPrecoCusto())
                .precoVenda(request.getPrecoVenda())
                .quantidadeEstoque(BigDecimal.ZERO)
                .estoqueMinimo(request.getEstoqueMinimo())
                .fornecedor(request.getFornecedor())
                .localizacao(request.getLocalizacao())
                .ativo(request.getAtivo() == null ? true : request.getAtivo())
                .build();
        produto = produtoRepository.save(produto);

        // A quantidade inicial entra pelo histórico, como qualquer outra mudança de estoque.
        BigDecimal inicial = request.getQuantidadeEstoque();
        if (inicial != null && inicial.signum() > 0) {
            movimentacaoService.movimentar(produto, TipoMovimentacao.ENTRADA, inicial,
                    MotivoMovimentacao.INVENTARIO, "Estoque inicial");
        }

        atividadeService.registrar(AcaoAtividade.CRIAR, ENTIDADE, produto.getId(), "Produto cadastrado · " + produto.getNome());
        return ProdutoResponse.fromEntity(produto);
    }

    @Transactional
    public ProdutoResponse update(Long id, ProdutoRequest request) {
        Produto produto = getProdutoOrThrow(id);

        if (!produto.getCodigo().equalsIgnoreCase(request.getCodigo())
                && produtoRepository.existsByCodigo(request.getCodigo())) {
            throw new BusinessException("Já existe um produto cadastrado com este código");
        }

        produto.setNome(request.getNome());
        produto.setCodigo(request.getCodigo());
        produto.setCodigoBarras(vazioParaNulo(request.getCodigoBarras()));
        produto.setCategoria(request.getCategoria());
        produto.setDescricao(request.getDescricao());
        produto.setUnidadeMedida(request.getUnidadeMedida());
        produto.setPrecoCusto(request.getPrecoCusto());
        produto.setPrecoVenda(request.getPrecoVenda());
        // quantidadeEstoque é ignorada aqui: o estoque só muda por movimentação.
        produto.setEstoqueMinimo(request.getEstoqueMinimo());
        produto.setFornecedor(request.getFornecedor());
        produto.setLocalizacao(request.getLocalizacao());
        if (request.getAtivo() != null) {
            produto.setAtivo(request.getAtivo());
        }

        Produto salvo = produtoRepository.save(produto);
        atividadeService.registrar(AcaoAtividade.EDITAR, ENTIDADE, salvo.getId(), "Produto editado · " + salvo.getNome());
        return ProdutoResponse.fromEntity(salvo);
    }

    @Transactional
    public void delete(Long id) {
        Produto produto = getProdutoOrThrow(id);
        String foto = produto.getFotoArquivo();
        produtoRepository.delete(produto);
        atividadeService.registrar(AcaoAtividade.EXCLUIR, ENTIDADE, id, "Produto excluído · " + produto.getNome());
        produtoFotoService.apagarArquivo(foto);
    }

    private Produto getProdutoOrThrow(Long id) {
        return produtoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com id " + id));
    }

    private static String vazioParaNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
