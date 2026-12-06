import { type DragEvent, useState } from 'react'
import { Button, Card, Form, InputGroup, Spinner } from 'react-bootstrap'
import { DEMO_MODE } from '../api'
import { Icon } from '../components/Icon'
import { Panel } from '../components/Panel'
import { formatNumber } from '../lib/format'

interface FormProps<T> {
  /** Which import is running, if any; both forms wait for it. */
  readonly running: 'file' | 'url' | undefined
  readonly onImport: (input: T) => void
}

function ImportButton({ busy, disabled, icon, children }: { readonly busy: boolean; readonly disabled: boolean; readonly icon: string; readonly children: string }) {
  return (
    <Button type="submit" disabled={disabled}>
      {busy ? <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" /> : <Icon name={icon} className="me-2" />}
      {children}
    </Button>
  )
}

export function FileImportCard({ running, onImport }: FormProps<File>) {
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const choose = (chosen: File | undefined) => chosen && setFile(chosen)
  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    choose(event.dataTransfer.files[0])
  }

  return (
    <Panel icon="file-earmark-arrow-up" title="Upload a CSV file" className="h-100">
      <Card.Body>
        <Form
          onSubmit={(event) => {
            event.preventDefault()
            if (file) onImport(file)
          }}
        >
          <label
            className={`drop-zone${dragging ? ' is-dragging' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <input type="file" accept=".csv,text/csv" className="visually-hidden" onChange={(event) => choose(event.target.files?.[0])} />
            <Icon name="filetype-csv" className="drop-zone-icon" />
            {file ? (
              <span>
                <strong>{file.name}</strong> · {formatNumber(file.size / 1024, 1)} KB
              </span>
            ) : (
              <span>
                Drop a <strong>.csv</strong> file here or <span className="link-primary">browse</span>
              </span>
            )}
            <span className="small text-secondary">Up to 20 MB · UTF-8 · header row required</span>
          </label>
          <div className="mt-3">
            <ImportButton busy={running === 'file'} disabled={!file || running !== undefined} icon="cloud-upload">
              Import file
            </ImportButton>
          </div>
        </Form>
      </Card.Body>
    </Panel>
  )
}

export function UrlImportCard({ running, onImport }: FormProps<string>) {
  const [url, setUrl] = useState('')
  return (
    <Panel icon="link-45deg" title="Import from a URL" className="h-100">
      <Card.Body>
        <Form
          onSubmit={(event) => {
            event.preventDefault()
            onImport(url.trim())
          }}
        >
          <Form.Group controlId="csv-url">
            <Form.Label className="small text-secondary">Public http(s) link to a CSV file</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <Icon name="globe2" />
              </InputGroup.Text>
              <Form.Control
                type="url"
                placeholder="https://example.org/aqmesh-vivacity-export.csv"
                value={url}
                required
                onChange={(event) => setUrl(event.target.value)}
              />
            </InputGroup>
          </Form.Group>
          <p className="small text-secondary mt-2">
            {DEMO_MODE
              ? 'In this preview the browser downloads the file, so the server must allow cross-origin requests.'
              : 'The server downloads the file. Private and local network addresses are refused unless enabled.'}
          </p>
          <ImportButton busy={running === 'url'} disabled={!url.trim() || running !== undefined} icon="cloud-download">
            Import from URL
          </ImportButton>
        </Form>
      </Card.Body>
    </Panel>
  )
}
