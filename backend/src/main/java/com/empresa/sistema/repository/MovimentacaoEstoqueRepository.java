package com.empresa.sistema.repository;

import com.empresa.sistema.entity.MovimentacaoEstoque;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface MovimentacaoEstoqueRepository extends JpaRepository<MovimentacaoEstoque, Long> {

    /** Filtros "vazios" usam sentinelas (0, '' e datas extremas), no mesmo padrão das outras buscas. */
    @EntityGraph(attributePaths = "produto")
    @Query("SELECT m FROM MovimentacaoEstoque m WHERE " +
            "(:produtoId = 0 OR m.produto.id = :produtoId) AND " +
            "(:tipo = '' OR CAST(m.tipo AS string) = :tipo) AND " +
            "(:termo = '' OR LOWER(m.produto.nome) LIKE LOWER(CONCAT('%', :termo, '%')) " +
            "   OR LOWER(m.produto.codigo) LIKE LOWER(CONCAT('%', :termo, '%'))) AND " +
            "m.data >= :inicio AND m.data < :fim")
    Page<MovimentacaoEstoque> search(@Param("produtoId") Long produtoId,
                                     @Param("tipo") String tipo,
                                     @Param("termo") String termo,
                                     @Param("inicio") LocalDateTime inicio,
                                     @Param("fim") LocalDateTime fim,
                                     Pageable pageable);
}
