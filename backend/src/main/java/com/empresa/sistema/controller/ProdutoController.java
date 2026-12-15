package com.empresa.sistema.controller;

import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.dto.ProdutoContagemResponse;
import com.empresa.sistema.dto.ProdutoRequest;
import com.empresa.sistema.dto.ProdutoResponse;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.service.ProdutoFotoService;
import com.empresa.sistema.service.ProdutoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/produtos")
@RequiredArgsConstructor
public class ProdutoController {

    private final ProdutoService produtoService;
    private final ProdutoFotoService produtoFotoService;

    @GetMapping
    public ResponseEntity<PageResponse<ProdutoResponse>> search(
            @RequestParam(required = false) String termo,
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) String situacao,
            @PageableDefault(size = 10, sort = "nome") Pageable pageable) {
        return ResponseEntity.ok(produtoService.search(termo, categoria, situacao, pageable));
    }

    @GetMapping("/contagem")
    public ResponseEntity<ProdutoContagemResponse> contagem() {
        return ResponseEntity.ok(produtoService.contagem());
    }

    @GetMapping("/categorias")
    public ResponseEntity<List<String>> categorias() {
        return ResponseEntity.ok(produtoService.categorias());
    }

    /** Usado pelo leitor de código de barras: 404 quando o código não está cadastrado. */
    @GetMapping("/leitura")
    public ResponseEntity<ProdutoResponse> leitura(@RequestParam String codigo) {
        return produtoService.findByCodigoLido(codigo)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResourceNotFoundException("Nenhum produto com o código " + codigo));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProdutoResponse> findById(@PathVariable Long id) {
        return ResponseEntity.ok(produtoService.findById(id));
    }

    @PostMapping
    public ResponseEntity<ProdutoResponse> create(@Valid @RequestBody ProdutoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(produtoService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProdutoResponse> update(@PathVariable Long id, @Valid @RequestBody ProdutoRequest request) {
        return ResponseEntity.ok(produtoService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        produtoService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, LocalDateTime>> uploadFoto(@PathVariable Long id,
                                                                 @RequestParam("arquivo") MultipartFile arquivo) {
        return ResponseEntity.ok(Map.of("fotoAtualizadaEm", produtoFotoService.salvar(id, arquivo)));
    }

    /** Servido só para usuário autenticado (a rota não está liberada no SecurityConfig). */
    @GetMapping("/{id}/foto")
    public ResponseEntity<byte[]> foto(@PathVariable Long id) {
        ProdutoFotoService.Foto foto = produtoFotoService.carregar(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.contentType()))
                .cacheControl(CacheControl.noCache().cachePrivate())
                .body(foto.conteudo());
    }

    @DeleteMapping("/{id}/foto")
    public ResponseEntity<Void> removerFoto(@PathVariable Long id) {
        produtoFotoService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
