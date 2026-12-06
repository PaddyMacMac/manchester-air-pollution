/** Minimal RFC 4180 CSV reader used by the in-browser demo API. */

export interface CsvLine {
  /** 1-based line in the file; the header is line 1. */
  readonly line: number
  readonly cells: readonly string[]
}

export interface CsvDocument {
  readonly headers: readonly string[]
  readonly lines: readonly CsvLine[]
}

export class CsvSyntaxError extends Error {}

export function parseCsv(text: string): CsvDocument {
  const records = readRecords(text.replace(/^﻿/, ''))
  const [header, ...data] = records
  if (!header) {
    return { headers: [], lines: [] }
  }
  return {
    headers: header.cells.map((cell) => cell.trim()),
    lines: data.filter((record) => record.cells.some((cell) => cell.trim() !== '')),
  }
}

function readRecords(text: string): CsvLine[] {
  const records: CsvLine[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 1
  let recordStart = 1

  const endCell = () => {
    cells.push(cell)
    cell = ''
  }
  const endRecord = () => {
    endCell()
    records.push({ line: recordStart, cells })
    cells = []
  }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"'
        index++
      } else if (char === '"') {
        quoted = false
      } else {
        if (char === '\n') line++
        cell += char
      }
    } else if (char === '"' && cell.trim() === '') {
      quoted = true
      cell = ''
    } else if (char === ',') {
      endCell()
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index++
      endRecord()
      line++
      recordStart = line
    } else {
      cell += char
    }
  }
  if (quoted) {
    throw new CsvSyntaxError(`Unterminated quoted value starting on line ${recordStart}`)
  }
  if (cell !== '' || cells.length > 0) {
    endRecord()
  }
  return records
}
