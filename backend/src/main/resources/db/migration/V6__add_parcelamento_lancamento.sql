-- Lançamentos parcelados e recorrentes (mensal fixo).
ALTER TABLE lancamento_financeiro ADD COLUMN grupo_id VARCHAR(36);
ALTER TABLE lancamento_financeiro ADD COLUMN parcela_numero INTEGER;
ALTER TABLE lancamento_financeiro ADD COLUMN parcela_total INTEGER;
ALTER TABLE lancamento_financeiro ADD COLUMN recorrencia VARCHAR(10);

ALTER TABLE lancamento_financeiro ADD CONSTRAINT ck_lancamento_recorrencia
    CHECK (recorrencia IS NULL OR recorrencia IN ('PARCELADO','MENSAL'));
ALTER TABLE lancamento_financeiro ADD CONSTRAINT ck_lancamento_parcela
    CHECK (parcela_numero IS NULL OR (parcela_numero >= 1 AND parcela_numero <= parcela_total));

CREATE INDEX idx_lancamento_grupo ON lancamento_financeiro (grupo_id);
