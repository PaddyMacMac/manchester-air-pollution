package com.example.mtp.importing.web;

import com.example.mtp.shared.InvalidRequestException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.net.URI;
import java.net.URISyntaxException;

/** Import request bodies; they exist only at the HTTP boundary. */
final class ImportDtos {

    private ImportDtos() {
    }

    record UrlImportRequest(@NotBlank @Size(max = 2048) String url) {

        URI toUri() {
            try {
                return new URI(url.strip());
            } catch (URISyntaxException _) {
                throw new InvalidRequestException("'" + url + "' is not a valid URL.");
            }
        }
    }
}
