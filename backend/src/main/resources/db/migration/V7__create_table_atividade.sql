-- Atividade recente (auditoria leve): quem fez o quê e quando.
CREATE TABLE atividade (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT,
    usuario_nome VARCHAR(150),
    acao VARCHAR(15) NOT NULL,
    entidade VARCHAR(30) NOT NULL,
    entidade_id BIGINT,
    descricao VARCHAR(255) NOT NULL,
    data TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_atividade_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL,
    CONSTRAINT ck_atividade_acao CHECK (acao IN ('CRIAR','EDITAR','EXCLUIR','PAGAR','MOVIMENTAR'))
);

CREATE INDEX idx_atividade_data ON atividade (data DESC);
CREATE INDEX idx_atividade_usuario ON atividade (usuario_id);
