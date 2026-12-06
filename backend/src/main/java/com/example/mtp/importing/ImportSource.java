package com.example.mtp.importing;

import java.net.URI;
import java.util.Objects;

/** Where the CSV to import comes from. */
public sealed interface ImportSource permits ImportSource.UploadedFile, ImportSource.RemoteUrl {

    String displayName();

    SourceType type();

    /** A file uploaded through the dashboard, already decoded as UTF-8. */
    record UploadedFile(String fileName, String content) implements ImportSource {

        public UploadedFile {
            Objects.requireNonNull(fileName, "fileName");
            Objects.requireNonNull(content, "content");
        }

        @Override
        public String displayName() {
            return fileName;
        }

        @Override
        public SourceType type() {
            return SourceType.FILE;
        }

        /** Keeps file contents out of logs. */
        @Override
        public String toString() {
            return "UploadedFile[fileName=" + fileName + ", characters=" + content.length() + "]";
        }
    }

    /** A CSV to download over HTTP(S). */
    record RemoteUrl(URI url) implements ImportSource {

        public RemoteUrl {
            Objects.requireNonNull(url, "url");
        }

        @Override
        public String displayName() {
            return url.toString();
        }

        @Override
        public SourceType type() {
            return SourceType.URL;
        }
    }
}
