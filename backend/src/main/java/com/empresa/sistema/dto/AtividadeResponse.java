package com.empresa.sistema.dto;

import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Atividade;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AtividadeResponse {

    private Long id;
    private Long usuarioId;
    private String usuarioNome;
    private AcaoAtividade acao;
    private String entidade;
    private Long entidadeId;
    private String descricao;
    private LocalDateTime data;

    public static AtividadeResponse fromEntity(Atividade a) {
        return AtividadeResponse.builder()
                .id(a.getId())
                .usuarioId(a.getUsuarioId())
                .usuarioNome(a.getUsuarioNome())
                .acao(a.getAcao())
                .entidade(a.getEntidade())
                .entidadeId(a.getEntidadeId())
                .descricao(a.getDescricao())
                .data(a.getData())
                .build();
    }
}
