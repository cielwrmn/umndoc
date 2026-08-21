import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { login, clearError } from '../../utils/redux/slice/authSlice'
import { RootState, AppDispatch } from '../../utils/redux/store'
import Button from '../../components/Button'
import toast from 'react-hot-toast'
import './Login.scss'
import { InputField } from 'components'

const Login: React.FC = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, error, loading } = useSelector((state: RootState) => state.auth)
  
  // Get redirect URL from query params
  const queryParams = new URLSearchParams(location.search)
  const redirectParam = queryParams.get('redirect') || '/umndoc/dashboard'

  useEffect(() => {
    dispatch(clearError())
    
    // Cek apakah sudah login dengan cara yang lebih reliable
    const token = localStorage.getItem('auth_token')
    const expiry = localStorage.getItem('auth_expiry')
    
    if (token && expiry) {
      const isExpired = Date.now() > parseInt(expiry)
      if (!isExpired) {
        // Sudah login, redirect ke dashboard
        navigate('/umndoc/dashboard', { replace: true })
        return
      }
    }
    
    // Juga cek Redux state
    if (user) {
      navigate('/umndoc/dashboard', { replace: true })
    }
  }, [user, navigate, dispatch])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!username.trim() || !password.trim()) {
      toast.error('Please enter username and password')
      return
    }

    setIsLoading(true)
    
    try {
      const result = await dispatch(login({ username, password }))
      
      if (login.fulfilled.match(result)) {
        toast.success('Login successful!')
        
        // Tunggu sebentar untuk memastikan token disimpan
        setTimeout(() => {
          navigate(redirectParam, { replace: true })
        }, 100)
        
      } else if (login.rejected.match(result)) {
        toast.error(result.error.message || 'Login failed')
      }
    } catch (error: any) {
      toast.error(error?.message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoToPublicSite = () => {
    navigate('/', { replace: true })
  }

  const handleGoToAdminLogin = () => {
    navigate('/umndoc/login', { replace: true })
  }

  const handleForgotPassword = () => {
    toast('Please contact system administrator to reset your password', {
      icon: '📞',
      duration: 5000
    })
  }

  // Check if this is admin login page
  const isAdminLogin = location.pathname === '/umndoc/login'

  return (
    <div className="login-container">
      <div className="login-wrapper">
        {/* Left Panel - Branding */}
        <div className="login-branding">
          <div className="brand-logo">
            <div className="logo-umndoc">
              <span className="logo-umn">UMN</span>
              <span className="logo-doc">DOC</span>
            </div>
            <div className="logo-subtitle">Documentation Portal</div>
          </div>
          
          <div className="brand-quote">
            <h2>BPH Management System</h2>
            <p>
              Sistem manajemen terintegrasi untuk BPH UMNDoc.
              Kelola crew, tugas, dan aktivitas dengan efisien.
            </p>
          </div>
          
          <div className="brand-features">
            <div className="feature">
              <div className="feature-icon">👥</div>
              <div className="feature-text">Crew Management</div>
            </div>
            <div className="feature">
              <div className="feature-icon">📋</div>
              <div className="feature-text">Assignment Tracking</div>
            </div>
            <div className="feature">
              <div className="feature-icon">📊</div>
              <div className="feature-text">Performance Analytics</div>
            </div>
          </div>
          
          {isAdminLogin ? (
            <button 
              onClick={handleGoToPublicSite}
              className="go-to-public-btn"
            >
              ← Kembali ke Portal Umum
            </button>
          ) : (
            <button 
              onClick={handleGoToAdminLogin}
              className="go-to-admin-btn"
            >
              🔐 Akses Area Admin BPH →
            </button>
          )}
        </div>

        {/* Right Panel - Login Form */}
        <div className="login-card">
          <div className="login-header">
            <h1 className="login-title">
              {isAdminLogin ? 'Admin BPH Login' : 'Login'}
            </h1>
            <p className="login-subtitle">
              {isAdminLogin 
                ? 'Masuk ke sistem admin BPH UMNDoc'
                : 'Portal Dokumentasi Universitas Multimedia Nusantara'
              }
            </p>
            
            {isAdminLogin && (
              <div className="admin-badge">
                🔒 Restricted Admin Area
              </div>
            )}
            
            {!isAdminLogin && (
              <div className="public-notice">
                Untuk akses admin BPH, silakan gunakan{' '}
                <button 
                  onClick={handleGoToAdminLogin}
                  className="admin-link"
                >
                  /umndoc/login
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <InputField
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                // autoFocus
              />
            </div>

            <div className="form-group">
              <InputField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <div className="form-options">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="forgot-password-btn"
              >
                Lupa password?
              </button>
            </div>

            {error && (
              <div className="error-message">
                <div className="error-icon">⚠️</div>
                <p>{error}</p>
              </div>
            )}

            <div className="form-group">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={loading || isLoading}
                className="login-button"
                size="lg"
              >
                {loading || isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Signing in...
                  </>
                ) : 'Sign In'}
              </Button>
            </div>

            <div className="login-security-notice">
              <div className="security-icon">🔐</div>
              <p className="security-text">
                Sistem ini menggunakan enkripsi end-to-end. 
                Pastikan Anda berada di lingkungan yang aman.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Login