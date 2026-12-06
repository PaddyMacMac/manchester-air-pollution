package com.example.mtp.importing.web;

import com.example.mtp.importing.web.ImportDtos.UrlImportRequest;
import com.example.mtp.importing.ImportCommand;
import com.example.mtp.importing.ImportFailure;
import com.example.mtp.importing.ImportHistoryUseCase;
import com.example.mtp.importing.ImportReadingsUseCase;
import com.example.mtp.importing.ImportResult;
import com.example.mtp.importing.ImportSource;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.ImportSummary;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * CSV imports. A readable file answers 201 with an import report (rejected lines included);
 * a file that cannot be used at all answers 422 with a problem detail.
 */
@Slf4j
@RestController
@RequestMapping("/api/imports")
@RequiredArgsConstructor
class ImportController {

    private static final HttpStatusCode UNPROCESSABLE_CONTENT = HttpStatusCode.valueOf(422);

    private final ImportReadingsUseCase importReadings;
    private final ImportHistoryUseCase importHistory;

    @PostMapping(path = "/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<?> importFile(@RequestParam("file") MultipartFile file, @AuthenticationPrincipal Jwt user) {
        return respond(importReadings.importCsv(new ImportCommand(CsvUploads.toSource(file), user.getSubject())));
    }

    @PostMapping(path = "/url", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<?> importUrl(@Valid @RequestBody UrlImportRequest request, @AuthenticationPrincipal Jwt user) {
        var source = new ImportSource.RemoteUrl(request.toUri());
        return respond(importReadings.importCsv(new ImportCommand(source, user.getSubject())));
    }

    @GetMapping
    List<ImportSummary> history(@RequestParam(defaultValue = "20") int limit) {
        return importHistory.recentImports(limit);
    }

    private static ResponseEntity<?> respond(ImportResult result) {
        return switch (result) {
            case ImportResult.Completed(var report) -> {
                log.info("Import {} of {} by {}: {} inserted, {} duplicates, {} rejected",
                        report.importId(), report.sourceName(), report.requestedBy(),
                        report.rowsInserted(), report.rowsDuplicate(), report.rowsRejected());
                yield ResponseEntity.status(HttpStatus.CREATED).body(report);
            }
            case ImportResult.Failed(var failure) -> {
                log.info("Import {} of {} by {} failed: {}",
                        failure.importId(), failure.sourceName(), failure.requestedBy(), failure.reason());
                yield ResponseEntity.status(UNPROCESSABLE_CONTENT).body(problem(failure));
            }
        };
    }

    private static ProblemDetail problem(ImportFailure failure) {
        var problem = ProblemDetail.forStatusAndDetail(UNPROCESSABLE_CONTENT, failure.reason());
        problem.setTitle("Import failed");
        problem.setProperty("importId", failure.importId());
        problem.setProperty("sourceName", failure.sourceName());
        problem.setProperty("importStatus", ImportStatus.FAILED);
        return problem;
    }
}
