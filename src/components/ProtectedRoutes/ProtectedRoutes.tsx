// components/ProtectedRoutes.tsx
import React, { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../utils/redux/store'
import { refreshToken } from '../../utils/redux/slice/authSlice'
import { authService } from '../../utils/firebase/services'

const ProtectedRoutes: React.FC = () => {
  const { user, token } = useSelector((state: RootState) => state.auth)
  const dispatch = useDispatch<AppDispatch>()
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    const checkAuth = async () => {
      // Cek token di localStorage
      const token = localStorage.getItem('auth_token')
      const expiry = localStorage.getItem('auth_expiry')
      
      if (!token || !expiry) {
        setLoading(false)
        return
      }
      
      // Cek expiry
      const isExpired = Date.now() > parseInt(expiry)
      
      if (isExpired) {
        // Token expired, coba refresh
        await dispatch(refreshToken())
      }
      
      setLoading(false)
    }

    checkAuth()
  }, [dispatch])

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3">Checking authentication...</span>
      </div>
    )
  }

  // Cek apakah user sudah login
  const currentUser = authService.getCurrentUser()
  const hasValidToken = authService.isAuthenticated()

  if (!currentUser || !hasValidToken) {
    // Simpan intended URL untuk redirect setelah login
    const from = location.pathname + location.search
    return <Navigate to={`/login?redirect=${encodeURIComponent(from)}`} replace />
  }

  return <Outlet />
}

export default ProtectedRoutes