package com.example.mtp.dashboard.application;

import com.example.mtp.dashboard.SensorSummary;

import java.util.List;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

/**
 * The sensor list every page asks for first, kept in memory until new readings arrive.
 * {@link #invalidate()} is called when the importing module announces an import.
 *
 * <p>A generation number keeps the cache honest: a list loaded while an import was being announced is
 * returned to its caller but not kept, so the next request loads the new figures.
 */
public final class SensorCatalogue {

    private record Snapshot(long generation, List<SensorSummary> sensors) {
    }

    private final Supplier<List<SensorSummary>> loader;
    private final AtomicLong generation = new AtomicLong();
    private final AtomicReference<Snapshot> snapshot = new AtomicReference<>();

    public SensorCatalogue(Supplier<List<SensorSummary>> loader) {
        this.loader = Objects.requireNonNull(loader, "loader");
    }

    public List<SensorSummary> sensors() {
        var current = snapshot.get();
        var wanted = generation.get();
        if (current != null && current.generation() == wanted) {
            return current.sensors();
        }
        var fresh = new Snapshot(wanted, List.copyOf(loader.get()));
        if (generation.get() == wanted) {
            snapshot.set(fresh);
        }
        return fresh.sensors();
    }

    public void invalidate() {
        generation.incrementAndGet();
        snapshot.set(null);
    }
}
