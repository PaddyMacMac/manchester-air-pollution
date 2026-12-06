# Sample data

The CSVs contain air-quality, weather and device-health readings from AQMesh pods, combined with
traffic readings from VivaCity sensors at ten sites in Manchester and Salford.

- `aqmesh_vivacity_manchester_2026-12-02.csv`: original 2 December 2026 export.
- `aqmesh_vivacity_manchester_2026-12-02_cleaned.csv`: cleaned version of that export.
- `generate_month.py`: creates the month used by the app and browser demo.

The generated hourly readings are synthetic demonstration data, not measurements. The 2 December
readings appended to the month are from the supplied export. To regenerate both app and demo files,
run `python data/generate_month.py` from the repository root.

The importer replaces five ozone placeholders in the raw export with zero-filled values and flags
seven readings marked `CHECK_CAL`. See [docs/TECHNICAL.md](../docs/TECHNICAL.md) for the import
format and cleaning behavior.
