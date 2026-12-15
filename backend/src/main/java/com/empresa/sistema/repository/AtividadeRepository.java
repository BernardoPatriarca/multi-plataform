package com.empresa.sistema.repository;

import com.empresa.sistema.entity.Atividade;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface AtividadeRepository extends JpaRepository<Atividade, Long> {

    @Query("SELECT a FROM Atividade a WHERE " +
            "(:usuarioId = 0 OR a.usuarioId = :usuarioId) AND " +
            "a.data >= :inicio AND a.data < :fim")
    Page<Atividade> search(@Param("usuarioId") Long usuarioId,
                           @Param("inicio") LocalDateTime inicio,
                           @Param("fim") LocalDateTime fim,
                           Pageable pageable);
}
