package com.empresa.sistema.controller;

import com.empresa.sistema.dto.MovimentacaoRequest;
import com.empresa.sistema.dto.MovimentacaoResponse;
import com.empresa.sistema.dto.PageResponse;
import com.empresa.sistema.service.MovimentacaoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/movimentacoes")
@RequiredArgsConstructor
public class MovimentacaoController {

    private final MovimentacaoService movimentacaoService;

    @GetMapping
    public ResponseEntity<PageResponse<MovimentacaoResponse>> search(
            @RequestParam(required = false) Long produtoId,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String termo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @PageableDefault(size = 20, sort = "data", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(movimentacaoService.search(produtoId, tipo, termo, inicio, fim, pageable));
    }

    /** AJUSTE (inventário) só para ADMIN; a regra fica no service. */
    @PostMapping
    public ResponseEntity<MovimentacaoResponse> create(@Valid @RequestBody MovimentacaoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(movimentacaoService.registrar(request));
    }
}
