package com.example.mtp.importing.web;

import com.example.mtp.importing.ImportSource;
import com.example.mtp.shared.InvalidRequestException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;

/** Turns a multipart upload into an {@link ImportSource}, rejecting what is clearly not a CSV. */
final class CsvUploads {

    private static final String DEFAULT_NAME = "upload.csv";

    private CsvUploads() {
    }

    static ImportSource.UploadedFile toSource(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("Choose a CSV file that is not empty.");
        }
        var name = Optional.ofNullable(file.getOriginalFilename())
                .map(CsvUploads::baseName)
                .filter(candidate -> !candidate.isBlank())
                .orElse(DEFAULT_NAME);
        if (!name.toLowerCase(Locale.ROOT).endsWith(".csv")) {
            throw new InvalidRequestException("Only .csv files can be imported; '" + name + "' is not one.");
        }
        try {
            return new ImportSource.UploadedFile(name, new String(file.getBytes(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file " + name, e);
        }
    }

    /** Some browsers send the full client path; keep only the file name, for / and \ separators alike. */
    static String baseName(String path) {
        var separator = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
        return path.substring(separator + 1).strip();
    }
}
