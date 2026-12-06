package com.example.mtp.importing.infrastructure.events;

import com.example.mtp.importing.ReadingsImported;
import com.example.mtp.importing.application.ImportEvents;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/** Publishes the importing module's events as Spring application events, for other modules to listen to. */
@Component
@RequiredArgsConstructor
class SpringImportEvents implements ImportEvents {

    private final ApplicationEventPublisher publisher;

    @Override
    public void readingsImported(ReadingsImported event) {
        publisher.publishEvent(event);
    }
}
