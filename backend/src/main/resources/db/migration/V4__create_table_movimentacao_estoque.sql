-- Movimentações de estoque: a quantidade do produto passa a mudar só por aqui.
CREATE TABLE movimentacao_estoque (
    id BIGSERIAL PRIMARY KEY,
    produto_id BIGINT NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    quantidade NUMERIC(12,3) NOT NULL,
    saldo_anterior NUMERIC(12,3) NOT NULL,
    saldo_posterior NUMERIC(12,3) NOT NULL,
    motivo VARCHAR(15) NOT NULL,
    observacao VARCHAR(255),
    usuario_id BIGINT,
    usuario_nome VARCHAR(150),
    data TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_movimentacao_produto FOREIGN KEY (produto_id) REFERENCES produto (id) ON DELETE CASCADE,
    CONSTRAINT fk_movimentacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL,
    CONSTRAINT ck_movimentacao_tipo CHECK (tipo IN ('ENTRADA','SAIDA','AJUSTE')),
    CONSTRAINT ck_movimentacao_motivo CHECK (motivo IN ('COMPRA','VENDA','PERDA','DEVOLUCAO','INVENTARIO')),
    CONSTRAINT ck_movimentacao_quantidade CHECK (quantidade >= 0),
    CONSTRAINT ck_movimentacao_saldo CHECK (saldo_posterior >= 0)
);

CREATE INDEX idx_movimentacao_produto ON movimentacao_estoque (produto_id);
CREATE INDEX idx_movimentacao_data ON movimentacao_estoque (data);

-- Registra o saldo que os produtos já tinham, para o histórico bater com a quantidade atual.
INSERT INTO movimentacao_estoque (produto_id, tipo, quantidade, saldo_anterior, saldo_posterior, motivo, observacao, data)
SELECT id, 'AJUSTE', quantidade_estoque, 0, quantidade_estoque, 'INVENTARIO', 'Saldo inicial', NOW()
FROM produto
WHERE quantidade_estoque > 0;
