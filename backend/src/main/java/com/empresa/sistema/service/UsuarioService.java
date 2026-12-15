package com.empresa.sistema.service;

import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.dto.UsuarioRequest;
import com.empresa.sistema.dto.UsuarioResponse;
import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Papel;
import com.empresa.sistema.entity.Usuario;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.repository.UsuarioRepository;
import com.empresa.sistema.security.UsuarioAtualService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Gestão de usuários. As rotas de listar, criar e excluir exigem ADMIN no controller;
 * aqui ficam as regras que dependem de quem é o alvo (editar o próprio perfil, papel,
 * não deixar o sistema sem nenhum ADMIN ativo).
 */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    static final String ENTIDADE = "USUARIO";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioAtualService usuarioAtualService;
    private final AtividadeService atividadeService;

    public PageResponse<UsuarioResponse> search(String nome, String login, Pageable pageable) {
        String nomeFiltro = (nome == null || nome.isBlank()) ? "" : nome.trim();
        String loginFiltro = (login == null || login.isBlank()) ? "" : login.trim();

        Page<Usuario> page = usuarioRepository.search(nomeFiltro, loginFiltro, pageable);
        Page<UsuarioResponse> responsePage = page.map(UsuarioResponse::fromEntity);
        return PageResponse.fromPage(responsePage);
    }

    public UsuarioResponse findById(Long id) {
        verificarAdminOuProprio(id);
        return UsuarioResponse.fromEntity(getUsuarioOrThrow(id));
    }

    public UsuarioResponse findByLogin(String login) {
        Usuario usuario = usuarioRepository.findByLogin(login)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));
        return UsuarioResponse.fromEntity(usuario);
    }

    @Transactional
    public UsuarioResponse create(UsuarioRequest request) {
        if (usuarioRepository.existsByLogin(request.getLogin())) {
            throw new BusinessException("Já existe um usuário cadastrado com este login");
        }
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new BusinessException("Senha é obrigatória para novo usuário");
        }

        Usuario usuario = Usuario.builder()
                .nome(request.getNome())
                .login(request.getLogin())
                .password(passwordEncoder.encode(request.getPassword()))
                .email(request.getEmail())
                .ativo(request.getAtivo() == null ? true : request.getAtivo())
                .papel(request.getPapel() == null ? Papel.OPERADOR : request.getPapel())
                .build();

        Usuario salvo = usuarioRepository.save(usuario);
        atividadeService.registrar(AcaoAtividade.CRIAR, ENTIDADE, salvo.getId(), "Usuário cadastrado · " + salvo.getNome());
        return UsuarioResponse.fromEntity(salvo);
    }

    @Transactional
    public UsuarioResponse update(Long id, UsuarioRequest request) {
        boolean admin = verificarAdminOuProprio(id);
        Usuario usuario = getUsuarioOrThrow(id);

        if (!usuario.getLogin().equalsIgnoreCase(request.getLogin())
                && usuarioRepository.existsByLogin(request.getLogin())) {
            throw new BusinessException("Já existe um usuário cadastrado com este login");
        }

        Papel novoPapel = usuario.getPapel();
        boolean novoAtivo = Boolean.TRUE.equals(usuario.getAtivo());
        if (admin) {
            if (request.getPapel() != null) {
                novoPapel = request.getPapel();
            }
            if (request.getAtivo() != null) {
                novoAtivo = request.getAtivo();
            }
        } else if ((request.getPapel() != null && request.getPapel() != usuario.getPapel())
                || (request.getAtivo() != null && request.getAtivo() != novoAtivo)) {
            throw new AccessDeniedException("Só administradores alteram papel ou status de usuários");
        }

        boolean deixaDeSerAdminAtivo = usuario.getPapel() == Papel.ADMIN && Boolean.TRUE.equals(usuario.getAtivo())
                && (novoPapel != Papel.ADMIN || !novoAtivo);
        if (deixaDeSerAdminAtivo) {
            garantirOutroAdmin();
        }

        usuario.setNome(request.getNome());
        usuario.setLogin(request.getLogin());
        usuario.setEmail(request.getEmail());
        usuario.setPapel(novoPapel);
        usuario.setAtivo(novoAtivo);
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            usuario.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        Usuario salvo = usuarioRepository.save(usuario);
        atividadeService.registrar(AcaoAtividade.EDITAR, ENTIDADE, salvo.getId(), "Usuário editado · " + salvo.getNome());
        return UsuarioResponse.fromEntity(salvo);
    }

    @Transactional
    public void delete(Long id) {
        Usuario usuario = getUsuarioOrThrow(id);
        if (usuario.getPapel() == Papel.ADMIN && Boolean.TRUE.equals(usuario.getAtivo())) {
            garantirOutroAdmin();
        }
        usuarioRepository.delete(usuario);
        atividadeService.registrar(AcaoAtividade.EXCLUIR, ENTIDADE, id, "Usuário excluído · " + usuario.getNome());
    }

    /** Retorna true se quem chama é ADMIN; senão exige que seja o próprio usuário. */
    private boolean verificarAdminOuProprio(Long id) {
        if (usuarioAtualService.isAdmin()) {
            return true;
        }
        boolean proprio = usuarioAtualService.usuario().map(u -> u.getId().equals(id)).orElse(false);
        if (!proprio) {
            throw new AccessDeniedException("Operador só pode ver e editar o próprio perfil");
        }
        return false;
    }

    private void garantirOutroAdmin() {
        if (usuarioRepository.countByPapelAndAtivoTrue(Papel.ADMIN) <= 1) {
            throw new BusinessException("O sistema precisa de pelo menos um administrador ativo");
        }
    }

    private Usuario getUsuarioOrThrow(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com id " + id));
    }
}
