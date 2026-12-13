package com.trajectory.file;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.FileTooLargeException;
import com.trajectory.common.exception.UnsupportedFileTypeException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FileStorageServiceTest {

    private static final byte[] TINY_PDF = "%PDF-1.7\n1 0 obj << >> endobj\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    @Mock
    private StoredFileRepository fileRepository;

    @Mock
    private StoredFileDataRepository dataRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private FileStorageService service;

    @BeforeEach
    void setUp() {
        service = new FileStorageService(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf: saves a real PDF and its bytes under the same ID")
    void storesPdf() {
        when(fileRepository.save(any(StoredFile.class))).thenAnswer(call -> {
            StoredFile file = call.getArgument(0);
            ReflectionTestUtils.setField(file, "id", 42L);
            return file;
        });

        StoredFile stored = service.storePdf(sanika, upload("My Resume.pdf", TINY_PDF));

        assertThat(stored.getOriginalFilename()).isEqualTo("My Resume.pdf");
        assertThat(stored.getContentType()).isEqualTo("application/pdf");
        assertThat(stored.getSizeBytes()).isEqualTo(TINY_PDF.length);
        ArgumentCaptor<StoredFileData> data = ArgumentCaptor.forClass(StoredFileData.class);
        verify(dataRepository).save(data.capture());
        assertThat(data.getValue().getFileId()).isEqualTo(42L);
        assertThat(data.getValue().getData()).isEqualTo(TINY_PDF);
    }

    @Test
    @DisplayName("storePdf (BR-11): a file renamed to .pdf but not a PDF inside is rejected")
    void rejectsFakePdf() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};

        assertThatThrownBy(() -> service.storePdf(sanika, upload("photo.pdf", jpeg)))
                .isInstanceOf(UnsupportedFileTypeException.class)
                .hasMessage("Only PDF files are accepted.");
        verifyNoInteractions(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf (BR-11): a file over 2 MB is rejected")
    void rejectsLargeFile() {
        byte[] big = new byte[FileStorageService.MAX_FILE_BYTES + 1];
        System.arraycopy(TINY_PDF, 0, big, 0, TINY_PDF.length);

        assertThatThrownBy(() -> service.storePdf(sanika, upload("big.pdf", big)))
                .isInstanceOf(FileTooLargeException.class)
                .hasMessage("The file is larger than 2 MB.");
        verifyNoInteractions(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storePdf (BR-11): exactly 2 MB is still allowed")
    void acceptsExactlyTwoMegabytes() {
        byte[] maxSize = new byte[FileStorageService.MAX_FILE_BYTES];
        System.arraycopy(TINY_PDF, 0, maxSize, 0, TINY_PDF.length);
        when(fileRepository.save(any(StoredFile.class))).thenAnswer(call -> call.getArgument(0));

        StoredFile stored = service.storePdf(sanika, upload("max.pdf", maxSize));

        assertThat(stored.getSizeBytes()).isEqualTo(FileStorageService.MAX_FILE_BYTES);
    }

    @Test
    @DisplayName("storePdf: an empty upload is a validation error on the file field")
    void rejectsEmptyFile() {
        assertThatThrownBy(() -> service.storePdf(sanika, upload("empty.pdf", new byte[0])))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors()).extracting(FieldErrorDetail::field).containsExactly("file"));
    }

    @Test
    @DisplayName("looksLikePdf: the %PDF- marker may come after a few leading bytes")
    void pdfMarkerMayBeOffset() {
        byte[] withPrefix = new byte[TINY_PDF.length + 3];
        Arrays.fill(withPrefix, 0, 3, (byte) ' ');
        System.arraycopy(TINY_PDF, 0, withPrefix, 3, TINY_PDF.length);

        assertThat(FileStorageService.looksLikePdf(withPrefix)).isTrue();
        assertThat(FileStorageService.looksLikePdf("hello".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(FileStorageService.looksLikePdf(new byte[0])).isFalse();
    }

    @Test
    @DisplayName("cleanFilename: keeps only the name, and makes sure it ends in .pdf")
    void cleansFilename() {
        assertThat(FileStorageService.cleanFilename("C:\\Users\\sanik\\Desktop\\Resume v2.pdf")).isEqualTo("Resume v2.pdf");
        assertThat(FileStorageService.cleanFilename("../../etc/passwd")).isEqualTo("passwd.pdf");
        assertThat(FileStorageService.cleanFilename(null)).isEqualTo("resume.pdf");
        assertThat(FileStorageService.cleanFilename("x".repeat(300) + ".pdf")).hasSize(255).endsWith(".pdf");
    }

    private static MockMultipartFile upload(String filename, byte[] bytes) {
        return new MockMultipartFile("file", filename, "application/pdf", bytes);
    }

    private static final byte[] TINY_PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 'I', 'H', 'D', 'R'};
    private static final byte[] TINY_JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};

    private void saveReturnsId() {
        when(fileRepository.save(any())).thenAnswer(call -> {
            StoredFile file = call.getArgument(0);
            ReflectionTestUtils.setField(file, "id", 7L);
            return file;
        });
    }

    @Test
    @DisplayName("storeCertificateFile (BR-17): PDF, PNG and JPG are saved with their real type and extension")
    void storesCertificateTypes() {
        saveReturnsId();

        StoredFile pdf = service.storeCertificateFile(sanika, new MockMultipartFile("file", "aws.pdf", "application/pdf", TINY_PDF));
        StoredFile png = service.storeCertificateFile(sanika, new MockMultipartFile("file", "badge", "image/png", TINY_PNG));
        StoredFile jpg = service.storeCertificateFile(sanika, new MockMultipartFile("file", "cert.JPEG", "image/jpeg", TINY_JPEG));

        assertThat(pdf.getContentType()).isEqualTo("application/pdf");
        assertThat(pdf.getOriginalFilename()).isEqualTo("aws.pdf");
        assertThat(png.getContentType()).isEqualTo("image/png");
        assertThat(png.getOriginalFilename()).isEqualTo("badge.png");
        assertThat(jpg.getContentType()).isEqualTo("image/jpeg");
        assertThat(jpg.getOriginalFilename()).isEqualTo("cert.JPEG");
    }

    @Test
    @DisplayName("storeCertificateFile (BR-17): the type comes from the content, not the name or the browser")
    void certificateTypeFromContent() {
        saveReturnsId();

        StoredFile file = service.storeCertificateFile(sanika, new MockMultipartFile("file", "photo.pdf", "application/pdf", TINY_PNG));

        assertThat(file.getContentType()).isEqualTo("image/png");
        assertThat(file.getOriginalFilename()).isEqualTo("photo.pdf.png");
    }

    @Test
    @DisplayName("storeCertificateFile (BR-17): other files, like a GIF or a Word file, are rejected")
    void rejectsOtherCertificateTypes() {
        byte[] gif = "GIF89a....".getBytes(StandardCharsets.US_ASCII);
        byte[] docx = {'P', 'K', 3, 4, 20, 0, 6, 0};

        for (byte[] bytes : new byte[][] {gif, docx}) {
            assertThatThrownBy(() -> service.storeCertificateFile(sanika, new MockMultipartFile("file", "x.png", "image/png", bytes)))
                    .isInstanceOf(UnsupportedFileTypeException.class)
                    .hasMessage("Only PDF, JPG and PNG files are accepted.");
        }
        verifyNoInteractions(fileRepository, dataRepository);
    }

    @Test
    @DisplayName("storeCertificateFile: over 2 MB is rejected, and an empty upload names all three types")
    void certificateSizeAndEmpty() {
        byte[] big = Arrays.copyOf(TINY_PNG, FileStorageService.MAX_FILE_BYTES + 1);

        assertThatThrownBy(() -> service.storeCertificateFile(sanika, new MockMultipartFile("file", "big.png", "image/png", big)))
                .isInstanceOf(FileTooLargeException.class);
        assertThatThrownBy(() -> service.storeCertificateFile(sanika, new MockMultipartFile("file", "e.png", "image/png", new byte[0])))
                .isInstanceOfSatisfying(ValidationFailedException.class, error -> assertThat(error.getFieldErrors())
                        .containsExactly(new FieldErrorDetail("file", "Choose a PDF, JPG or PNG file to upload.")));
    }
}
