package com.trajectory.file;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.FileTooLargeException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.UnsupportedFileTypeException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Saves uploaded files in the database and reads them back (BR-11, BR-17).
 * Called from other services inside their transactions.
 */
@Service
public class FileStorageService {

    public static final int MAX_FILE_BYTES = 2 * 1024 * 1024;
    public static final String PDF = "application/pdf";
    public static final String JPEG = "image/jpeg";
    public static final String PNG = "image/png";

    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final int SIGNATURE_SEARCH_BYTES = 1024;
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};

    private final StoredFileRepository fileRepository;
    private final StoredFileDataRepository dataRepository;

    public FileStorageService(StoredFileRepository fileRepository, StoredFileDataRepository dataRepository) {
        this.fileRepository = fileRepository;
        this.dataRepository = dataRepository;
    }

    /** Checks the upload is a real PDF of at most 2 MB, then saves it. */
    public StoredFile storePdf(User owner, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw new ValidationFailedException(List.of(new FieldErrorDetail("file", "Choose a PDF file to upload.")));
        }
        if (upload.getSize() > MAX_FILE_BYTES) {
            throw new FileTooLargeException();
        }

        byte[] bytes = readBytes(upload);
        // Check the file's content, not its name: renaming photo.jpg to photo.pdf must not get through.
        if (!looksLikePdf(bytes)) {
            throw new UnsupportedFileTypeException();
        }

        StoredFile file = fileRepository.save(new StoredFile(owner, cleanFilename(upload.getOriginalFilename()), PDF, bytes.length));
        dataRepository.save(new StoredFileData(file.getId(), bytes));
        return file;
    }

    /**
     * Checks a certificate file is a real PDF, JPG or PNG of at most 2 MB, then saves it (BR-17).
     * The type comes from the file's first bytes, so a renamed file can't get through.
     */
    public StoredFile storeCertificateFile(User owner, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw new ValidationFailedException(List.of(
                    new FieldErrorDetail("file", "Choose a PDF, JPG or PNG file to upload.")));
        }
        if (upload.getSize() > MAX_FILE_BYTES) {
            throw new FileTooLargeException();
        }

        byte[] bytes = readBytes(upload);
        String type = detectCertificateType(bytes);
        if (type == null) {
            throw new UnsupportedFileTypeException("Only PDF, JPG and PNG files are accepted.");
        }

        String extension = switch (type) {
            case PNG -> ".png";
            case JPEG -> ".jpg";
            default -> ".pdf";
        };
        String filename = cleanFilename(upload.getOriginalFilename(), "certificate", extension);
        StoredFile file = fileRepository.save(new StoredFile(owner, filename, type, bytes.length));
        dataRepository.save(new StoredFileData(file.getId(), bytes));
        return file;
    }

    /** "application/pdf", "image/png" or "image/jpeg" from the first bytes, or null for anything else. */
    static String detectCertificateType(byte[] bytes) {
        if (startsWith(bytes, PNG_SIGNATURE)) {
            return PNG;
        }
        if (startsWith(bytes, JPEG_SIGNATURE)) {
            return JPEG;
        }
        if (looksLikePdf(bytes)) {
            return PDF;
        }
        return null;
    }

    private static boolean startsWith(byte[] bytes, byte[] signature) {
        if (bytes.length < signature.length) {
            return false;
        }
        for (int i = 0; i < signature.length; i++) {
            if (bytes[i] != signature[i]) {
                return false;
            }
        }
        return true;
    }

    public FileContent load(StoredFile file) {
        StoredFileData data = dataRepository.findById(file.getId())
                .orElseThrow(() -> new ResourceNotFoundException("File not found."));
        return new FileContent(file.getOriginalFilename(), file.getContentType(), data.getData());
    }

    public void delete(StoredFile file) {
        dataRepository.deleteById(file.getId());
        fileRepository.delete(file);
    }

    /** A PDF starts with "%PDF-". The standard lets it appear within the first 1024 bytes. */
    static boolean looksLikePdf(byte[] bytes) {
        int limit = Math.min(bytes.length, SIGNATURE_SEARCH_BYTES) - PDF_SIGNATURE.length;
        for (int start = 0; start <= limit; start++) {
            boolean match = true;
            for (int i = 0; i < PDF_SIGNATURE.length; i++) {
                if (bytes[start + i] != PDF_SIGNATURE[i]) {
                    match = false;
                    break;
                }
            }
            if (match) {
                return true;
            }
        }
        return false;
    }

    /** Keeps only the file name (no folders), at most 255 characters, ending in .pdf. */
    static String cleanFilename(String original) {
        return cleanFilename(original, "resume", ".pdf");
    }

    /**
     * Keeps only the file name (no folders), at most 255 characters, ending in the extension for its real type.
     * A JPG may already end in ".jpeg", which is kept.
     */
    static String cleanFilename(String original, String defaultName, String extension) {
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).strip();
        if (name.isEmpty()) {
            name = defaultName + extension;
        }
        String lower = name.toLowerCase();
        boolean hasExtension = lower.endsWith(extension) || (extension.equals(".jpg") && lower.endsWith(".jpeg"));
        if (!hasExtension) {
            name = name + extension;
        }
        if (name.length() > 255) {
            name = name.substring(0, 255 - extension.length()) + extension;
        }
        return name;
    }

    private static byte[] readBytes(MultipartFile upload) {
        try {
            return upload.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file", e);
        }
    }
}
