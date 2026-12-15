package com.empresa.sistema.job;

import com.empresa.sistema.service.LancamentoFinanceiroService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Todo dia, logo após a meia-noite, marca como VENCIDO o lançamento PENDENTE
 * com vencimento anterior a hoje. Roda também ao subir o backend, para cobrir
 * os dias em que ele ficou desligado.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LancamentoVencidoJob {

    private final LancamentoFinanceiroService lancamentoService;

    @Scheduled(cron = "${app.jobs.vencidos-cron:0 5 0 * * *}")
    public void executar() {
        int alterados = lancamentoService.marcarVencidos(LocalDate.now());
        if (alterados > 0) {
            log.info("{} lançamento(s) marcado(s) como vencido(s)", alterados);
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    public void aoIniciar() {
        executar();
    }
}
