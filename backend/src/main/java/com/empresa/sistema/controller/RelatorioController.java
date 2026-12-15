package com.empresa.sistema.controller;

import com.empresa.sistema.dto.DashboardResponse;
import com.empresa.sistema.service.ExportacaoService;
import com.empresa.sistema.service.RelatorioService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

@RestController
@RequestMapping("/relatorios")
@RequiredArgsConstructor
public class RelatorioController {

    private final RelatorioService relatorioService;
    private final ExportacaoService exportacaoService;

    /** periodo: 7D, MES (padrão), TRIMESTRE ou ANO. */
    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> dashboard(@RequestParam(required = false) String periodo) {
        return ResponseEntity.ok(relatorioService.dashboard(periodo));
    }

    /** formato=csv|pdf, tipo=financeiro|estoque, inicio/fim no formato yyyy-MM-dd (padrão: mês atual). */
    @GetMapping("/export")
    public ResponseEntity<byte[]> exportar(
            @RequestParam String formato,
            @RequestParam String tipo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        ExportacaoService.Arquivo arquivo = exportacaoService.exportar(
                ExportacaoService.parseFormato(formato), ExportacaoService.parseTipo(tipo), inicio, fim);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(arquivo.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(arquivo.nome(), StandardCharsets.UTF_8).build().toString())
                .body(arquivo.conteudo());
    }
}
