package com.example.mtp.airquality;

/** Where a stored value came from. */
public enum DataQuality {
    /** Value as measured by the sensor. */
    MEASURED,
    /** The sensor reported a placeholder; the value was replaced with 0.0. */
    ZERO_FILLED
}
