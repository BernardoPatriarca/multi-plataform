package com.empresa.sistema.repository;

import com.empresa.sistema.entity.Produto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {

    boolean existsByCodigo(String codigo);

    /**
     * situacao: '' (todos), ABAIXO_MINIMO (ativo e quantidade <= mínimo), SEM_ESTOQUE (ativo e zerado)
     * ou INATIVOS.
     */
    @Query("SELECT p FROM Produto p WHERE " +
            "(:termo = '' OR LOWER(p.nome) LIKE LOWER(CONCAT('%', :termo, '%')) " +
            "   OR LOWER(p.codigo) LIKE LOWER(CONCAT('%', :termo, '%')) " +
            "   OR LOWER(COALESCE(p.codigoBarras, '')) LIKE LOWER(CONCAT('%', :termo, '%'))) AND " +
            "(:categoria = '' OR LOWER(p.categoria) LIKE LOWER(CONCAT('%', :categoria, '%'))) AND " +
            "(:situacao = '' " +
            "   OR (:situacao = 'ABAIXO_MINIMO' AND p.ativo = true AND p.quantidadeEstoque <= p.estoqueMinimo) " +
            "   OR (:situacao = 'SEM_ESTOQUE' AND p.ativo = true AND p.quantidadeEstoque = 0) " +
            "   OR (:situacao = 'INATIVOS' AND p.ativo = false))")
    Page<Produto> search(@Param("termo") String termo,
                         @Param("categoria") String categoria,
                         @Param("situacao") String situacao,
                         Pageable pageable);

    /** Busca exata usada pelo leitor de código de barras (aceita também o código interno). */
    @Query("SELECT p FROM Produto p WHERE p.codigoBarras = :codigo OR p.codigo = :codigo ORDER BY p.ativo DESC, p.id ASC")
    List<Produto> findByCodigoLido(@Param("codigo") String codigo, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Produto p WHERE p.id = :id")
    Optional<Produto> findByIdForUpdate(@Param("id") Long id);

    long countByAtivoFalse();

    @Query("SELECT COUNT(p) FROM Produto p WHERE p.ativo = true AND p.quantidadeEstoque = 0")
    long countSemEstoque();

    @Query("SELECT DISTINCT p.categoria FROM Produto p WHERE p.categoria IS NOT NULL AND p.categoria <> '' ORDER BY p.categoria")
    List<String> findCategorias();

    @Query("SELECT COALESCE(SUM(p.quantidadeEstoque * p.precoCusto), 0) FROM Produto p WHERE p.ativo = true")
    BigDecimal sumCustoEstoque();

    long countByAtivoTrue();

    @Query("SELECT COUNT(p) FROM Produto p WHERE p.ativo = true AND p.quantidadeEstoque <= p.estoqueMinimo")
    long countEstoqueBaixo();

    @Query("SELECT p FROM Produto p WHERE p.ativo = true AND p.quantidadeEstoque <= p.estoqueMinimo " +
            "ORDER BY (p.quantidadeEstoque - p.estoqueMinimo) ASC")
    List<Produto> findEstoqueBaixo(Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.quantidadeEstoque * p.precoVenda), 0) FROM Produto p WHERE p.ativo = true")
    BigDecimal sumValorEstoque();

    @Query("SELECT COALESCE(p.categoria, 'Sem categoria') as categoria, COUNT(p) as quantidade, " +
            "COALESCE(SUM(p.quantidadeEstoque * p.precoVenda), 0) as valor " +
            "FROM Produto p WHERE p.ativo = true GROUP BY p.categoria ORDER BY valor DESC")
    List<CategoriaResumoProjection> resumoPorCategoria();
}
