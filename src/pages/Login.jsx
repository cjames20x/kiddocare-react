import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { login, completeMfaLogin, logout } = useAuth()
  const navigate = useNavigate()
  const STAFF_ROLES = ['admin', 'clinic_manager', 'doctor', 'staff']

  function enforceGuardianRole(role) {
    if (role && STAFF_ROLES.includes(role)) {
      logout()
      setError('Admin and staff credentials cannot be used to sign in as a user. Please use the Admin Login.')
      return false
    }
    return true
  }
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Set once the backend says this account needs a second factor.
  const [mfaPendingToken, setMfaPendingToken] = useState(null)
  const [mfaCode, setMfaCode] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      // Read the live field values at submit time. Browser autofill can
      // populate the inputs without firing React's onChange, leaving the
      // `email`/`password` state empty on the first click — which the
      // backend rightly rejected as "invalid". Reading the DOM here (with
      // state as a fallback) makes the first submit use the real values.
      const form = e.currentTarget
      const emailVal = (form.elements.email?.value ?? email).trim()
      const passwordVal = form.elements.password?.value ?? password
      setEmail(emailVal)
      setPassword(passwordVal)
      const result = await login(emailVal, passwordVal)
      if (result.role && STAFF_ROLES.includes(result.role)) {
        logout()
        setError('Admin and staff credentials cannot be used to sign in as a user. Please use the Admin Login.')
        return
      }
      if (result.mfaRequired) {
        setMfaPendingToken(result.mfaPendingToken)
      } else {
        if (!enforceGuardianRole(result.user?.role)) return
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleMfaSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await completeMfaLogin(mfaPendingToken, mfaCode)
      if (!enforceGuardianRole(user?.role)) return
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Invalid code. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Navbar />
      <div className="auth-body">
        <div className="auth-bg"></div>
        <div className="auth-overlay"></div>

        <div className="auth-card">
          <img src="/images/kiddocare-logo.png" alt="KiddoCare" className="auth-logo auth-logo--lg" />

          {!mfaPendingToken ? (
            <>
              <h2>Welcome back</h2>
              <p className="auth-sub spaced">Sign in to manage your child's health records</p>
              {error && <p className="auth-error">{error}</p>}
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email" name="email" placeholder="juan@gmail.com" required
                    value={email} onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group password-wrap">
                  <label>Password:</label>
                  <div className="pw-input-wrap">
                    <input
                      type={showPw ? 'text' : 'password'} name="password" placeholder="Enter your password" required
                      value={password} onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="toggle-pw"
                      onClick={() => setShowPw(!showPw)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <a href="#" className="forgot-link">Forgot password?</a>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Login account'}
                </button>
              </form>
              <p className="auth-links">Don't have an account? <Link to="/signup">Sign Up</Link></p>
              <p className="auth-links" style={{marginTop: '0.5rem', fontSize: '0.85rem'}}><Link to="/admin">Admin Login</Link></p>
            </>
          ) : (
            <>
              <h2>Two-step verification</h2>
              <p className="auth-sub spaced">Open your authenticator app (e.g. Google Authenticator) and enter the current 6-digit code for <strong>KiddoCare</strong>.</p>
              {error && <p className="auth-error">{error}</p>}
              <form onSubmit={handleMfaSubmit}>
                <div className="form-group">
                  <label>Authentication code:</label>
                  <input
                    type="text" inputMode="numeric" placeholder="123456" required
                    value={mfaCode} onChange={(e) => setMfaCode(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Verifying…' : 'Verify & log in'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => { setMfaPendingToken(null); setError('') }}>
                  ← Back
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      <Footer />
    </>
  )
}
