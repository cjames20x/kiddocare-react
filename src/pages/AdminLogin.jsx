import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const STAFF_ROLES = ['admin', 'clinic_manager', 'doctor', 'staff']

export default function AdminLogin() {
  const { login, logout } = useAuth()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function enforceStaffRole(user) {
    if (!STAFF_ROLES.includes(user.role)) {
      logout()
      setError('This portal is for clinic staff accounts, not guardian accounts.')
      return false
    }
    return true
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      // Read the live field values at submit time so browser autofill
      // (which can skip React's onChange on the first click) doesn't make
      // the first attempt post empty credentials and get a false "invalid".
      const form = e.currentTarget
      const emailVal = (form.elements.email?.value ?? email).trim()
      const passwordVal = form.elements.password?.value ?? password
      setEmail(emailVal)
      setPassword(passwordVal)
      const result = await login(emailVal, passwordVal)
      // Staff accounts never require MFA. Only guardian accounts do, so an
      // MFA challenge here means a guardian tried the staff portal — reject it.
      if (result.mfaRequired) {
        setError('This portal is for clinic staff accounts, not guardian accounts.')
        return
      }
      if (enforceStaffRole(result.user)) {
        navigate('/admin-dashboard')
      }
    } catch (err) {
      setError(err.message || 'Invalid admin credentials')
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

          <h2>Admin Login</h2>
          <p className="auth-sub spaced">Sign in to access the administrator dashboard</p>
          {error && <p className="auth-error">{error}</p>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email:</label>
              <input
                type="email" name="email" placeholder="admin@gmail.com" required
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
              {submitting ? 'Signing in…' : 'Login to Admin'}
            </button>
          </form>
        </div>
      </div>
      <Footer />
    </>
  )
}
