import type { ImportOutcome, ImportReport } from '../api/types'

/** Where an import is: nothing yet, running from a file or a URL, finished, or refused by the server. */
export type ImportState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'running'; readonly source: 'file' | 'url' }
  | { readonly kind: 'finished'; readonly outcome: ImportOutcome }
  | { readonly kind: 'failed'; readonly message: string }

export function storedReadings(outcome: ImportOutcome): boolean {
  return outcome.kind === 'completed' && outcome.report.rowsInserted > 0
}

/** The four counts an import reports, in the order they are shown. */
export function importCounts(report: ImportReport) {
  return [
    { label: 'Lines read', value: report.rowsRead, icon: 'file-earmark-text' },
    { label: 'New readings stored', value: report.rowsInserted, icon: 'database-check' },
    { label: 'Already stored (skipped)', value: report.rowsDuplicate, icon: 'files' },
    { label: 'Rejected', value: report.rowsRejected, icon: 'file-earmark-x' },
  ] as const
}
