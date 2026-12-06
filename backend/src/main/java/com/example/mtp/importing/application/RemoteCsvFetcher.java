package com.example.mtp.importing.application;

import java.net.URI;

/** Downloads a CSV over HTTP(S). */
public interface RemoteCsvFetcher {

    /**
     * @return the body decoded as UTF-8
     * @throws SourceUnavailableException when the address is not allowed or the download fails
     */
    String fetch(URI url);
}
