// components/PublicRoutes.tsx
import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { RootState } from '../../utils/redux/store'
import { authService } from '../../utils/firebase/services'

const PublicRoutes: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth)
  const location = useLocation()
  const isAuthenticated = authService.isAuthenticated()

  // Jika user sudah login, redirect ke dashboard
  if (user || isAuthenticated) {
    // Cek apakah dia mencoba akses /umndoc/login atau /login
    if (location.pathname === '/login' || location.pathname === '/umndoc/login') {
      return <Navigate to="/umndoc/dashboard" replace />
    }
    return <Navigate to="/umndoc/dashboard" replace />
  }

  return <Outlet />
}

export default PublicRoutes