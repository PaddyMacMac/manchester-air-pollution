import { useActionState, useState } from 'react'
import { Alert, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from 'react-bootstrap'
import { ApiError, DEMO_MODE } from '../api'
import street from '../assets/signin-street.webp'
import { Icon, IconChip } from '../components/Icon'
import { APP_NAME, APP_NAME_LINES } from '../components/appName'
import { BrandLogo } from '../components/Brand'
import { AppFooter } from '../layout/AppFooter'
import { useAuth } from './AuthContext'

const FACTS = [
  { icon: 'geo-alt', text: 'Ten roadside and background sites across Manchester and Salford' },
  { icon: 'cloud-haze2', text: 'NO₂, PM2.5, PM10, ozone, CO, CO₂ and weather from AQMesh pods' },
  { icon: 'car-front', text: 'Vehicle counts and speeds from VivaCity traffic sensors' },
  { icon: 'heart-pulse', text: 'Safe, warning and high levels from the WHO 2021 guidelines or the UK index' },
  { icon: 'cloud-arrow-up', text: 'Upload the readings as CSV files or import them from a URL' },
] as const

/** The account the app creates on first start, in both the full app and the browser-only version. */
const SAMPLE_ACCOUNT = { username: 'demo', password: 'demo' } as const

/** Maps a failed sign-in to what the person should do next. */
function signInError(failure: unknown): string {
  if (failure instanceof ApiError && (failure.status === 401 || failure.status === 400)) {
    return 'Incorrect username or password.'
  }
  return 'The server could not be reached. Check that the backend is running and try again.'
}

export function LoginPage() {
  const { state, login } = useAuth()
  const [username, setUsername] = useState<string>(SAMPLE_ACCOUNT.username)
  const [error, signIn, signingIn] = useActionState(async (_previous: string | null, form: FormData) => {
    try {
      await login(username.trim(), String(form.get('password') ?? ''))
      return null
    } catch (failure) {
      return signInError(failure)
    }
  }, null)
  const notice = state.status === 'signed-out' ? state.notice : undefined

  return (
    <div className="login-shell">
      <Container as="main" fluid="xxl" className="login-page px-xl-4">
        <Row className="g-4 g-xl-5 align-items-center">
          <Col lg={7}>
            <section className="login-intro">
              {/* The logo beside the name, set on two lines as tall as the logo, at every width. */}
              <div className="login-brand">
                <BrandLogo size={96} className="login-brand-logo" />
                <h1 className="login-title">
                  <span>{APP_NAME_LINES[0]}</span> <span>{APP_NAME_LINES[1]}</span>
                </h1>
              </div>
              <p className="login-lead">
                See how clean the air is at roadside sites across Manchester: when and where pollution is
                worst, how it compares with health guidelines, and how it follows the traffic.
              </p>
              <ul className="list-unstyled login-facts d-none d-lg-grid">
                {FACTS.map((fact) => (
                  <li key={fact.icon}>
                    <IconChip name={fact.icon} size="sm" />
                    <span>{fact.text}</span>
                  </li>
                ))}
              </ul>
              <img className="login-scene d-none d-lg-block" src={street} alt="" width={1184} height={880} />
            </section>
          </Col>

          <Col lg={5}>
            <Card className="login-card">
              <Card.Body className="p-4 p-sm-5">
                <h2 className="login-heading">
                  <IconChip name="shield-lock" />
                  Sign in
                </h2>
                <p className="text-secondary mb-4">to {APP_NAME}</p>

                {notice && !error && (
                  <Alert variant="info" className="py-2" role="status">
                    <Icon name="info-circle" className="me-2" />
                    {notice}
                  </Alert>
                )}
                {error && (
                  <Alert variant="danger" className="py-2">
                    <Icon name="exclamation-triangle" className="me-2" />
                    {error}
                  </Alert>
                )}

                <Form action={signIn}>
                  <Form.Group className="mb-3" controlId="username">
                    <Form.Label>Username</Form.Label>
                    <InputGroup size="lg">
                      <InputGroup.Text>
                        <Icon name="person" />
                      </InputGroup.Text>
                      <Form.Control
                        name="username"
                        autoComplete="username"
                        required
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                      />
                    </InputGroup>
                  </Form.Group>
                  <Form.Group className="mb-4" controlId="password">
                    <Form.Label>Password</Form.Label>
                    <InputGroup size="lg">
                      <InputGroup.Text>
                        <Icon name="key" />
                      </InputGroup.Text>
                      <Form.Control
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        defaultValue={SAMPLE_ACCOUNT.password}
                        required
                      />
                    </InputGroup>
                  </Form.Group>
                  <Button type="submit" size="lg" className="w-100" disabled={signingIn}>
                    {signingIn ? (
                      <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                    ) : (
                      <Icon name="box-arrow-in-right" className="me-2" />
                    )}
                    {signingIn ? 'Signing in…' : 'Sign in'}
                  </Button>
                </Form>

                <div className="sample-account" role="note" aria-label="Sample account">
                  <IconChip name="person-badge" size="sm" />
                  <div className="sample-account-text">
                    <strong>Sample account</strong>
                    <dl className="sample-account-fields">
                      <dt>Username</dt>
                      <dd>{SAMPLE_ACCOUNT.username}</dd>
                      <dt>Password</dt>
                      <dd>{SAMPLE_ACCOUNT.password}</dd>
                    </dl>
                    {DEMO_MODE && <span className="text-secondary">This preview runs in your browser; nothing is saved.</span>}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
      <AppFooter />
    </div>
  )
}
