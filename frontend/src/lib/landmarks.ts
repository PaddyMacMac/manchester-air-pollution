/**
 * Manchester landmarks drawn on the sensor map as reference points, so a reader can place each
 * sensor. Positions are WGS84, rounded to four decimals (about 10 m). Landmarks right next to a
 * sensor (the Town Hall, Beetham Tower) are left out: their markers would sit under its circle.
 */
export interface Landmark {
  readonly name: string
  readonly latitude: number
  readonly longitude: number
}

export const LANDMARKS: readonly Landmark[] = [
  { name: 'Manchester Cathedral', latitude: 53.4851, longitude: -2.2446 },
  { name: 'Piccadilly station', latitude: 53.4774, longitude: -2.2309 },
  { name: 'University of Manchester', latitude: 53.4668, longitude: -2.2339 },
  { name: 'Old Trafford', latitude: 53.4631, longitude: -2.2913 },
  { name: 'Etihad Stadium', latitude: 53.4831, longitude: -2.2004 },
]
