package com.empresa.sistema.security;

import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

/** Acesso ao usuário autenticado na requisição atual (para auditoria e regras de papel). */
@Service
@RequiredArgsConstructor
public class UsuarioAtualService {

    public static final String ROLE_ADMIN = "ROLE_ADMIN";

    private final UsuarioRepository usuarioRepository;

    public Optional<Usuario> usuario() {
        Authentication auth = autenticacao();
        if (auth == null) {
            return Optional.empty();
        }
        return usuarioRepository.findByLogin(auth.getName());
    }

    public boolean isAdmin() {
        Authentication auth = autenticacao();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> ROLE_ADMIN.equals(a.getAuthority()));
    }

    private Authentication autenticacao() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }
        return auth;
    }
}
