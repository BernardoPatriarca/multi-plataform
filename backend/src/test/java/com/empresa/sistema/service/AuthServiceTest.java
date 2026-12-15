package com.empresa.sistema.service;

import com.empresa.sistema.dto.RegisterRequest;
import com.empresa.sistema.entity.Papel;
import com.empresa.sistema.repository.UsuarioRepository;
import com.empresa.sistema.security.JwtService;
import com.empresa.sistema.security.LoginAttemptService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;
    @Mock
    private LoginAttemptService loginAttemptService;

    @InjectMocks
    private AuthService service;

    private RegisterRequest request() {
        RegisterRequest r = new RegisterRequest();
        r.setNome("Bernardo");
        r.setLogin("bernardo");
        r.setPassword("senha1234");
        return r;
    }

    @Test
    void primeiroUsuarioCadastradoViraAdmin() {
        when(usuarioRepository.count()).thenReturn(0L);
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.register(request()).getPapel()).isEqualTo(Papel.ADMIN);
    }

    @Test
    void demaisUsuariosEntramComoOperador() {
        when(usuarioRepository.count()).thenReturn(3L);
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.register(request()).getPapel()).isEqualTo(Papel.OPERADOR);
    }
}
