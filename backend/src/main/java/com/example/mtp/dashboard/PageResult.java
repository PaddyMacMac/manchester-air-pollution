package com.example.mtp.dashboard;

import java.util.List;

/** One page of results plus the totals needed to draw pagination. */
public record PageResult<T>(List<T> items, int page, int size, long totalItems, int totalPages) {

    public PageResult {
        items = List.copyOf(items);
    }

    public static <T> PageResult<T> of(List<T> items, PageRequest request, long totalItems) {
        var totalPages = (int) Math.ceilDiv(totalItems, (long) request.size());
        return new PageResult<>(items, request.page(), request.size(), totalItems, totalPages);
    }
}
