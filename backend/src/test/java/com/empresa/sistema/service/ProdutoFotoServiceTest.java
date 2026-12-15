package com.empresa.sistema.service;

import com.empresa.sistema.entity.Produto;
import com.empresa.sistema.exception.BusinessException;
import com.empresa.sistema.repository.ProdutoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProdutoFotoServiceTest {

    @Mock
    private ProdutoRepository produtoRepository;
    @Mock
    private AtividadeService atividadeService;

    @TempDir
    Path pasta;

    private ProdutoFotoService service;
    private Produto produto;

    @BeforeEach
    void setUp() {
        service = new ProdutoFotoService(produtoRepository, atividadeService, pasta.toString());
        produto = Produto.builder().id(1L).nome("Café").build();
        lenient().when(produtoRepository.findById(1L)).thenReturn(Optional.of(produto));
        lenient().when(produtoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static byte[] imagem(int largura, int altura, String formato) throws IOException {
        BufferedImage img = new BufferedImage(largura, altura, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, formato, out);
        return out.toByteArray();
    }

    @Test
    void reduzParaNoMaximo800pxEGravaNaPasta() throws IOException {
        MockMultipartFile arquivo = new MockMultipartFile("arquivo", "foto.png", "image/png", imagem(1600, 1200, "png"));

        service.salvar(1L, arquivo);

        assertThat(produto.getFotoArquivo()).startsWith("produto-1-").endsWith(".jpg");
        Path salvo = pasta.resolve(produto.getFotoArquivo());
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(Files.readAllBytes(salvo)));
        assertThat(lida.getWidth()).isEqualTo(800);
        assertThat(lida.getHeight()).isEqualTo(600);
        assertThat(service.carregar(1L).contentType()).isEqualTo("image/jpeg");
    }

    @Test
    void trocarAFotoApagaOArquivoAnterior() throws IOException {
        service.salvar(1L, new MockMultipartFile("arquivo", "a.jpg", "image/jpeg", imagem(100, 100, "jpg")));
        String primeiro = produto.getFotoArquivo();

        service.salvar(1L, new MockMultipartFile("arquivo", "b.jpg", "image/jpeg", imagem(100, 100, "jpg")));

        assertThat(Files.exists(pasta.resolve(primeiro))).isFalse();
        assertThat(Files.exists(pasta.resolve(produto.getFotoArquivo()))).isTrue();
    }

    @Test
    void recusaTipoNaoAceito() {
        MockMultipartFile gif = new MockMultipartFile("arquivo", "a.gif", "image/gif", new byte[]{1, 2, 3});
        assertThatThrownBy(() -> service.salvar(1L, gif)).isInstanceOf(BusinessException.class)
                .hasMessageContaining("JPEG, PNG ou WebP");
    }

    @Test
    void recusaArquivoQueNaoEhImagemMesmoComContentTypeCerto() {
        MockMultipartFile falso = new MockMultipartFile("arquivo", "a.png", "image/png",
                "<script>alert(1)</script>".getBytes());
        assertThatThrownBy(() -> service.salvar(1L, falso)).isInstanceOf(BusinessException.class);
    }

    @Test
    void recusaArquivoMaiorQue2Mb() {
        byte[] grande = new byte[(int) ProdutoFotoService.TAMANHO_MAXIMO + 1];
        MockMultipartFile arquivo = new MockMultipartFile("arquivo", "a.jpg", "image/jpeg", grande);
        assertThatThrownBy(() -> service.salvar(1L, arquivo)).isInstanceOf(BusinessException.class)
                .hasMessageContaining("2 MB");
    }

    @Test
    void assinaturas() throws IOException {
        assertThat(ProdutoFotoService.assinaturaValida(imagem(2, 2, "png"))).isTrue();
        assertThat(ProdutoFotoService.assinaturaValida(imagem(2, 2, "jpg"))).isTrue();
        assertThat(ProdutoFotoService.assinaturaValida("RIFF0000WEBPVP8 ".getBytes())).isTrue();
        assertThat(ProdutoFotoService.assinaturaValida("GIF89a000000".getBytes())).isFalse();
    }

    @Test
    void imagemPequenaNaoEhAmpliada() {
        BufferedImage pequena = new BufferedImage(300, 200, BufferedImage.TYPE_INT_RGB);
        BufferedImage r = ProdutoFotoService.redimensionar(pequena, 800);
        assertThat(r.getWidth()).isEqualTo(300);
    }

    @Test
    void produtoSemFotoDa404() {
        when(produtoRepository.findById(1L)).thenReturn(Optional.of(produto));
        assertThatThrownBy(() -> service.carregar(1L))
                .isInstanceOf(com.empresa.sistema.exception.ResourceNotFoundException.class);
    }
}
