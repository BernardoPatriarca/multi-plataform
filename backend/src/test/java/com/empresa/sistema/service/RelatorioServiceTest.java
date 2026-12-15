package com.empresa.sistema.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class RelatorioServiceTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 12, 15);

    @Test
    void esteMesComparaComOMesAnterior() {
        RelatorioService.Intervalo i = RelatorioService.intervalo(RelatorioService.Periodo.MES, HOJE);

        assertThat(i.inicio()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(i.fim()).isEqualTo(LocalDate.of(2026, 12, 31));
        assertThat(i.inicioAnterior()).isEqualTo(LocalDate.of(2026, 11, 1));
        assertThat(i.fimAnterior()).isEqualTo(LocalDate.of(2026, 11, 30));
    }

    @Test
    void seteDiasIncluiHoje() {
        RelatorioService.Intervalo i = RelatorioService.intervalo(RelatorioService.Periodo.SETE_DIAS, HOJE);

        assertThat(i.inicio()).isEqualTo(LocalDate.of(2026, 12, 9));
        assertThat(i.fim()).isEqualTo(HOJE);
        assertThat(i.fimAnterior()).isEqualTo(LocalDate.of(2026, 12, 8));
        assertThat(i.inicioAnterior()).isEqualTo(LocalDate.of(2026, 12, 2));
    }

    @Test
    void trimestreEAnoDoCalendario() {
        RelatorioService.Intervalo t = RelatorioService.intervalo(RelatorioService.Periodo.TRIMESTRE, HOJE);
        assertThat(t.inicio()).isEqualTo(LocalDate.of(2026, 10, 1));
        assertThat(t.fim()).isEqualTo(LocalDate.of(2026, 12, 31));
        assertThat(t.inicioAnterior()).isEqualTo(LocalDate.of(2026, 7, 1));
        assertThat(t.fimAnterior()).isEqualTo(LocalDate.of(2026, 9, 30));

        RelatorioService.Intervalo a = RelatorioService.intervalo(RelatorioService.Periodo.ANO, HOJE);
        assertThat(a.inicio()).isEqualTo(LocalDate.of(2026, 1, 1));
        assertThat(a.inicioAnterior()).isEqualTo(LocalDate.of(2025, 1, 1));
    }

    @Test
    void periodoInvalidoOuVazioViraEsteMes() {
        assertThat(RelatorioService.parsePeriodo(null)).isEqualTo(RelatorioService.Periodo.MES);
        assertThat(RelatorioService.parsePeriodo("xyz")).isEqualTo(RelatorioService.Periodo.MES);
        assertThat(RelatorioService.parsePeriodo("7d")).isEqualTo(RelatorioService.Periodo.SETE_DIAS);
        assertThat(RelatorioService.parsePeriodo("ano")).isEqualTo(RelatorioService.Periodo.ANO);
    }
}
