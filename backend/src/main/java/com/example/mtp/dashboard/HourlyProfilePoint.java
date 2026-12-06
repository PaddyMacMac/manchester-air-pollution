package com.example.mtp.dashboard;

import java.math.BigDecimal;

/** Average of a metric for one hour of the day (local reporting time zone) and one site type. */
public record HourlyProfilePoint(String siteType, int hourOfDay, BigDecimal average, long samples) {
}
