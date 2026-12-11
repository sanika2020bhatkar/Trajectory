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
 * Saves uploaded files in the database and reads them back (BR-11).
 * Called from other services inside their transactions.
 */
@Service
public class FileStorageService {

    public static final int MAX_FILE_BYTES = 2 * 1024 * 1024;
    public static final String PDF = "application/pdf";

    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final int SIGNATURE_SEARCH_BYTES = 1024;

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
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).strip();
        if (name.isEmpty()) {
            name = "resume.pdf";
        }
        if (!name.toLowerCase().endsWith(".pdf")) {
            name = name + ".pdf";
        }
        if (name.length() > 255) {
            name = name.substring(0, 251) + ".pdf";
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
