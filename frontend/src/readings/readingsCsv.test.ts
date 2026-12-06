import { describe, expect, it } from 'vitest'
import type { MetricView, ReadingRow } from '../api/types'
import { csvField, readingsCsv, readingsFileName } from './readingsCsv'

const NO2: MetricView = { code: 'NO2', label: 'Nitrogen dioxide', unit: 'µg/m³', category: 'POLLUTANT' }
const VEHICLES: MetricView = { code: 'VEHICLE_COUNT', label: 'Vehicles per 15 minutes', unit: 'vehicles', category: 'TRAFFIC' }

const ROW: ReadingRow = {
  readingId: 'r-1',
  sensorId: 'MCR-006',
  locationName: 'Regent Road, Salford',
  siteType: 'URBAN_ROADSIDE',
  timestamp: '2026-12-02T21:04:00Z',
  status: 'OK',
  values: { NO2: 33.2 },
  zeroFilled: [],
}

describe('readings as CSV', () => {
  it('quotes only the fields that need it', () => {
    expect(csvField('plain')).toBe('plain')
    expect(csvField('Regent Road, Salford')).toBe('"Regent Road, Salford"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
    expect(csvField(undefined)).toBe('')
  })

  it('writes a header and one line per row, leaving missing values empty', () => {
    expect(readingsCsv([ROW], [NO2, VEHICLES])).toBe(
      'timestamp_utc,sensor_id,location,site_type,status,NO2 (µg/m³),VEHICLE_COUNT (vehicles)\r\n' +
        '2026-12-02T21:04:00Z,MCR-006,"Regent Road, Salford",URBAN_ROADSIDE,OK,33.2,\r\n',
    )
  })

  it('names the file by date and page', () => {
    expect(readingsFileName(0, new Date('2026-12-06T09:00:00Z'))).toBe('readings-2026-12-06-page-1.csv')
  })
})
