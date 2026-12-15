package com.empresa.sistema.service;

import com.empresa.sistema.dto.AtividadeResponse;
import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Atividade;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.repository.AtividadeRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Auditoria leve: os services chamam {@link #registrar} ao criar, editar, excluir,
 * marcar como pago e movimentar estoque. Roda na mesma transação da operação.
 */
@Service
@RequiredArgsConstructor
public class AtividadeService {

    static final LocalDateTime INICIO_SEM_FILTRO = LocalDateTime.of(1970, 1, 1, 0, 0);
    static final LocalDateTime FIM_SEM_FILTRO = LocalDateTime.of(9999, 12, 31, 0, 0);
    private static final int MAX_DESCRICAO = 255;

    private final AtividadeRepository atividadeRepository;
    private final UsuarioAtualService usuarioAtualService;

    @Transactional
    public void registrar(AcaoAtividade acao, String entidade, Long entidadeId, String descricao) {
        Optional<Usuario> usuario = usuarioAtualService.usuario();
        String texto = descricao.length() > MAX_DESCRICAO ? descricao.substring(0, MAX_DESCRICAO - 1) + "…" : descricao;

        atividadeRepository.save(Atividade.builder()
                .usuarioId(usuario.map(Usuario::getId).orElse(null))
                .usuarioNome(usuario.map(Usuario::getNome).orElse("Sistema"))
                .acao(acao)
                .entidade(entidade)
                .entidadeId(entidadeId)
                .descricao(texto)
                .build());
    }

    public PageResponse<AtividadeResponse> search(Long usuarioId, LocalDate inicio, LocalDate fim, Pageable pageable) {
        return PageResponse.fromPage(atividadeRepository.search(
                usuarioId == null ? 0L : usuarioId,
                inicio == null ? INICIO_SEM_FILTRO : inicio.atStartOfDay(),
                fim == null ? FIM_SEM_FILTRO : fim.plusDays(1).atStartOfDay(),
                pageable
        ).map(AtividadeResponse::fromEntity));
    }
}
