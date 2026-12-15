-- Foto do produto: o arquivo fica em disco (UPLOAD_DIR); aqui só o nome do arquivo.
ALTER TABLE produto ADD COLUMN foto_arquivo VARCHAR(255);
ALTER TABLE produto ADD COLUMN foto_atualizada_em TIMESTAMP;
