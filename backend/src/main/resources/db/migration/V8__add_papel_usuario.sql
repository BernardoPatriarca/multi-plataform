-- Papéis de usuário: ADMIN gerencia tudo; OPERADOR tem restrições.
ALTER TABLE usuario ADD COLUMN papel VARCHAR(10) NOT NULL DEFAULT 'OPERADOR';
ALTER TABLE usuario ADD CONSTRAINT ck_usuario_papel CHECK (papel IN ('ADMIN','OPERADOR'));

-- O primeiro usuário cadastrado vira ADMIN.
UPDATE usuario SET papel = 'ADMIN' WHERE id = (SELECT MIN(id) FROM usuario);
