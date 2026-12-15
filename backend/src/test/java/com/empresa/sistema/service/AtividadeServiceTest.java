package com.empresa.sistema.service;

import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Atividade;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.repository.AtividadeRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AtividadeServiceTest {

    @Mock
    private AtividadeRepository repository;
    @Mock
    private UsuarioAtualService usuarioAtualService;

    @InjectMocks
    private AtividadeService service;

    @Test
    void registraComOUsuarioLogado() {
        when(usuarioAtualService.usuario()).thenReturn(Optional.of(Usuario.builder().id(4L).nome("Ana").build()));

        service.registrar(AcaoAtividade.PAGAR, "LANCAMENTO", 9L, "Venda balcão marcada como paga");

        ArgumentCaptor<Atividade> captor = ArgumentCaptor.forClass(Atividade.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getUsuarioId()).isEqualTo(4L);
        assertThat(captor.getValue().getUsuarioNome()).isEqualTo("Ana");
        assertThat(captor.getValue().getEntidadeId()).isEqualTo(9L);
    }

    @Test
    void semUsuarioRegistraComoSistemaECortaTextoLongo() {
        when(usuarioAtualService.usuario()).thenReturn(Optional.empty());

        service.registrar(AcaoAtividade.EDITAR, "PRODUTO", 1L, "x".repeat(400));

        ArgumentCaptor<Atividade> captor = ArgumentCaptor.forClass(Atividade.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getUsuarioNome()).isEqualTo("Sistema");
        assertThat(captor.getValue().getDescricao()).hasSize(255);
    }
}
