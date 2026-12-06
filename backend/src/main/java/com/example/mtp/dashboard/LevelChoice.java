package com.example.mtp.dashboard;

import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;

import java.util.Objects;

/** What the readings table asks for beyond the common filter: every reading, or one level of one variable. */
public sealed interface LevelChoice {

    LevelChoice ANY = new AnyLevel();

    record AnyLevel() implements LevelChoice {
    }

    /** Only the readings where {@code metric} is at {@code band} under {@code guide}. */
    record AtLevel(Metric metric, HealthGuide guide, HealthBand band) implements LevelChoice {

        public AtLevel {
            Objects.requireNonNull(metric, "metric");
            Objects.requireNonNull(guide, "guide");
            Objects.requireNonNull(band, "band");
        }
    }
}
