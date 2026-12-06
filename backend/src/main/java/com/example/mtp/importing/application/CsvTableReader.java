package com.example.mtp.importing.application;


/** Splits CSV text into a header and raw lines. */
public interface CsvTableReader {

    /**
     * @throws InvalidCsvException when the text is not CSV at all, e.g. an unterminated quote
     */
    CsvTable read(String content);
}
