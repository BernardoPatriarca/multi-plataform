package com.empresa.sistema.service;

import com.empresa.sistema.entity.AcaoAtividade;
import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.exception.ResourceNotFoundException;
import com.empresa.sistema.repository.ProdutoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

/**
 * Foto do produto: aceita JPEG, PNG ou WebP de até 2 MB, reduz para no máximo 800 px
 * e grava em disco (UPLOAD_DIR). O nome do arquivo é gerado aqui, nunca vem do cliente.
 */
@Service
public class ProdutoFotoService {

    public static final long TAMANHO_MAXIMO = 2L * 1024 * 1024;
    static final int LADO_MAXIMO = 800;
    private static final Set<String> TIPOS_ACEITOS = Set.of("image/jpeg", "image/png", "image/webp");

    private final ProdutoRepository produtoRepository;
    private final AtividadeService atividadeService;
    private final Path pasta;

    public ProdutoFotoService(ProdutoRepository produtoRepository,
                              AtividadeService atividadeService,
                              @Value("${app.upload-dir}") String uploadDir) {
        this.produtoRepository = produtoRepository;
        this.atividadeService = atividadeService;
        this.pasta = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    public record Foto(byte[] conteudo, String contentType) {
    }

    @Transactional
    public LocalDateTime salvar(Long produtoId, MultipartFile arquivo) {
        Produto produto = produtoRepository.findById(produtoId)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com id " + produtoId));

        if (arquivo == null || arquivo.isEmpty()) {
            throw new BusinessException("Envie uma imagem");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO) {
            throw new BusinessException("A foto deve ter no máximo 2 MB");
        }
        String contentType = arquivo.getContentType() == null ? "" : arquivo.getContentType().toLowerCase();
        if (!TIPOS_ACEITOS.contains(contentType)) {
            throw new BusinessException("Formato não aceito. Use JPEG, PNG ou WebP");
        }

        byte[] bytes;
        try {
            bytes = arquivo.getBytes();
        } catch (IOException e) {
            throw new BusinessException("Não foi possível ler a imagem enviada");
        }
        if (!assinaturaValida(bytes)) {
            throw new BusinessException("O arquivo não é uma imagem JPEG, PNG ou WebP válida");
        }

        BufferedImage original;
        try {
            original = ImageIO.read(new ByteArrayInputStream(bytes));
        } catch (IOException e) {
            original = null;
        }
        if (original == null) {
            throw new BusinessException("Não foi possível ler a imagem enviada");
        }

        BufferedImage reduzida = redimensionar(original, LADO_MAXIMO);
        boolean transparente = reduzida.getColorModel().hasAlpha();
        String extensao = transparente ? "png" : "jpg";
        String nome = "produto-" + produtoId + "-" + UUID.randomUUID() + "." + extensao;

        try {
            Files.createDirectories(pasta);
            Path destino = resolver(nome);
            try (OutputStream out = Files.newOutputStream(destino)) {
                if (transparente) {
                    ImageIO.write(reduzida, "png", out);
                } else {
                    gravarJpeg(reduzida, out);
                }
            }
        } catch (IOException e) {
            throw new BusinessException("Não foi possível salvar a foto");
        }

        String anterior = produto.getFotoArquivo();
        produto.setFotoArquivo(nome);
        produto.setFotoAtualizadaEm(LocalDateTime.now());
        produtoRepository.save(produto);
        apagarArquivo(anterior);

        atividadeService.registrar(AcaoAtividade.EDITAR, ProdutoService.ENTIDADE, produtoId, "Foto atualizada · " + produto.getNome());
        return produto.getFotoAtualizadaEm();
    }

    public Foto carregar(Long produtoId) {
        Produto produto = produtoRepository.findById(produtoId)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com id " + produtoId));
        if (produto.getFotoArquivo() == null) {
            throw new ResourceNotFoundException("Produto sem foto");
        }
        try {
            byte[] conteudo = Files.readAllBytes(resolver(produto.getFotoArquivo()));
            String tipo = produto.getFotoArquivo().endsWith(".png") ? "image/png" : "image/jpeg";
            return new Foto(conteudo, tipo);
        } catch (IOException e) {
            throw new ResourceNotFoundException("Arquivo da foto não encontrado");
        }
    }

    @Transactional
    public void remover(Long produtoId) {
        Produto produto = produtoRepository.findById(produtoId)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado com id " + produtoId));
        String arquivo = produto.getFotoArquivo();
        produto.setFotoArquivo(null);
        produto.setFotoAtualizadaEm(LocalDateTime.now());
        produtoRepository.save(produto);
        apagarArquivo(arquivo);
        atividadeService.registrar(AcaoAtividade.EDITAR, ProdutoService.ENTIDADE, produtoId, "Foto removida · " + produto.getNome());
    }

    public void apagarArquivo(String nome) {
        if (nome == null) {
            return;
        }
        try {
            Files.deleteIfExists(resolver(nome));
        } catch (IOException | BusinessException ignored) {
            // Arquivo órfão não impede a operação; pode ser limpo depois.
        }
    }

    /** Garante que o arquivo fica dentro da pasta de uploads. */
    private Path resolver(String nome) {
        Path caminho = pasta.resolve(nome).normalize();
        if (!caminho.startsWith(pasta)) {
            throw new BusinessException("Nome de arquivo inválido");
        }
        return caminho;
    }

    /** Confere a assinatura do arquivo (não basta confiar no Content-Type enviado). */
    static boolean assinaturaValida(byte[] b) {
        if (b == null || b.length < 12) {
            return false;
        }
        boolean jpeg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpeg || png || webp;
    }

    static BufferedImage redimensionar(BufferedImage original, int ladoMaximo) {
        int largura = original.getWidth();
        int altura = original.getHeight();
        double escala = Math.min(1.0, (double) ladoMaximo / Math.max(largura, altura));
        int novaLargura = Math.max(1, (int) Math.round(largura * escala));
        int novaAltura = Math.max(1, (int) Math.round(altura * escala));
        boolean alpha = original.getColorModel().hasAlpha();

        BufferedImage destino = new BufferedImage(novaLargura, novaAltura,
                alpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D g = destino.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(original, 0, 0, novaLargura, novaAltura, null);
        g.dispose();
        return destino;
    }

    private static void gravarJpeg(BufferedImage imagem, OutputStream out) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpg").next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(0.85f);
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(ios);
            writer.write(null, new IIOImage(imagem, null, null), param);
        } finally {
            writer.dispose();
        }
    }
}
