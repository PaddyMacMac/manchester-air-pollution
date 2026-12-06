package com.example.mtp.importing;


/** Validate a CSV and store its readings in the normalised tables. */
public interface ImportReadingsUseCase {

    ImportResult importCsv(ImportCommand command);
}
