package com.empresa.sistema.service;

import com.empresa.sistema.dto.UsuarioRequest;
import com.empresa.sistema.dto.UsuarioResponse;
import com.empresa.sistema.entity.Papel;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.UsuarioRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private UsuarioAtualService usuarioAtualService;
    @Mock
    private AtividadeService atividadeService;

    @InjectMocks
    private UsuarioService service;

    private Usuario usuario(long id, Papel papel) {
        return Usuario.builder().id(id).nome("U" + id).login("u" + id).papel(papel).ativo(true).build();
    }

    private UsuarioRequest request(String login, Papel papel) {
        UsuarioRequest r = new UsuarioRequest();
        r.setNome("Novo nome");
        r.setLogin(login);
        r.setPapel(papel);
        return r;
    }

    @Test
    void operadorNaoEditaOutroUsuario() {
        when(usuarioAtualService.isAdmin()).thenReturn(false);
        when(usuarioAtualService.usuario()).thenReturn(Optional.of(usuario(2, Papel.OPERADOR)));

        assertThatThrownBy(() -> service.update(3L, request("u3", null)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void operadorEditaOProprioPerfilMasNaoOPapel() {
        Usuario eu = usuario(2, Papel.OPERADOR);
        when(usuarioAtualService.isAdmin()).thenReturn(false);
        when(usuarioAtualService.usuario()).thenReturn(Optional.of(eu));
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(eu));

        assertThatThrownBy(() -> service.update(2L, request("u2", Papel.ADMIN)))
                .isInstanceOf(AccessDeniedException.class);

        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        UsuarioResponse r = service.update(2L, request("u2", null));
        assertThat(r.getNome()).isEqualTo("Novo nome");
        assertThat(r.getPapel()).isEqualTo(Papel.OPERADOR);
    }

    @Test
    void naoRebaixaOUltimoAdmin() {
        Usuario admin = usuario(1, Papel.ADMIN);
        when(usuarioAtualService.isAdmin()).thenReturn(true);
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(usuarioRepository.countByPapelAndAtivoTrue(Papel.ADMIN)).thenReturn(1L);

        assertThatThrownBy(() -> service.update(1L, request("u1", Papel.OPERADOR)))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("pelo menos um administrador");
    }

    @Test
    void naoExcluiOUltimoAdmin() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(usuario(1, Papel.ADMIN)));
        when(usuarioRepository.countByPapelAndAtivoTrue(Papel.ADMIN)).thenReturn(1L);

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(BusinessException.class);
        verify(usuarioRepository, never()).delete(any());
    }

    @Test
    void novoUsuarioSemPapelEntraComoOperador() {
        UsuarioRequest r = request("ana", null);
        r.setPassword("senha1234");
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.create(r).getPapel()).isEqualTo(Papel.OPERADOR);
    }
}
