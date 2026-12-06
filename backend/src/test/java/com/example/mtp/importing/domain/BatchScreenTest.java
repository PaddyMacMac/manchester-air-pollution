package com.example.mtp.importing.domain;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;

class BatchScreenTest {

    private final ReadingRowMapper mapper = new ReadingRowMapper();
    private final BatchScreen screen = new BatchScreen();

    @Test
    void rejectsARepeatedGuid() {
        var first = mapper.map(RowFixture.line2().toRow());
        var repeat = mapper.map(RowFixture.line2().with("time_stamp", "2026-12-02T07:00:00Z").atLine(9).toRow());

        var screened = screen.screen(List.of(first, repeat));

        assertSame(first, screened.get(0));
        var rejected = assertInstanceOf(RowResult.Rejected.class, screened.get(1));
        assertEquals(List.of("guid: 200b2903-4642-4c45-8d03-f17af4d375c1 already appears on line 2"), rejected.errors());
    }

    @Test
    void rejectsASecondReadingForTheSameSensorAndTime() {
        var first = mapper.map(RowFixture.line2().toRow());
        var repeat = mapper.map(RowFixture.line2()
                .with("guid", "11111111-2222-3333-4444-555555555555")
                .atLine(5)
                .toRow());

        var rejected = assertInstanceOf(RowResult.Rejected.class, screen.screen(List.of(first, repeat)).get(1));

        assertEquals(List.of("time_stamp: sensor MCR-008 already has a reading at 2026-12-02T06:06:05Z on line 2"),
                rejected.errors());
    }

    @Test
    void rejectsASensorDescribedDifferentlyFromItsFirstLine() {
        var first = mapper.map(RowFixture.line2().toRow());
        var moved = mapper.map(RowFixture.line2()
                .with("guid", "11111111-2222-3333-4444-555555555555")
                .with("time_stamp", "2026-12-02T09:00:00Z")
                .with("location_name", "Somewhere else")
                .atLine(7)
                .toRow());

        var rejected = assertInstanceOf(RowResult.Rejected.class, screen.screen(List.of(first, moved)).get(1));

        assertEquals(List.of("sensor_id: MCR-008 is 'A6 Stockport Road, Levenshulme' (suburban_roadside) on line 2"
                + " but 'Somewhere else' (suburban_roadside) here"), rejected.errors());
    }

    @Test
    void passesRejectedRowsThroughUnchanged() {
        var rejected = new RowResult.Rejected(3, List.of("guid: value is missing"));

        assertEquals(List.of(rejected), screen.screen(List.of(rejected)));
    }
}
