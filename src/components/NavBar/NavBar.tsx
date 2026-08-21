import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../../utils/redux/store'
import { logout } from '../../utils/redux/slice/authSlice'
import Button from '../../components/Button'
import Logo from '../../assets/Pict/Logo.jpeg'
import './NavBar.scss' // Pastikan file SCSS ini ada atau sesuaikan dengan styling Anda

const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { user } = useSelector((state: RootState) => state.auth)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const formatTimeLeft = () => {
    const expiryStr = localStorage.getItem('auth_expiry')
    if (!expiryStr) return 'Session expired'
    
    const expiry = parseInt(expiryStr)
    const now = Date.now()
    const diff = expiry - now
    
    if (diff <= 0) return 'Session expired'
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    return `${hours}h ${minutes}m left`
  }

  // Jika tidak ada user, tidak render navbar
  if (!user) return null

  const navLinks = [
    { path: 'umndoc/dashboard', label: 'Dashboard' },
    { path: '/umndoc/crew', label: 'Crew Management' },
    { path: '/umndoc/assignments', label: 'Assignments' },
    { path: '/umndoc/job-roles', label: 'Job Roles' },
    { path: '/umndoc/users', label: 'User Management' },
    { path: '/umndoc/bph-management', label: 'BPH Management' }
  ]

  return (
    <nav className="navbars">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/dashboard" className="flex items-center space-x-2">
            {/* <div className="w-8 h-8 bg-primary-yellow rounded-lg"></div> */}
            <img src={Logo} className='rounded-full w-8 h-8'/>
            <span className="text-xl font-bold text-primary-dark">BPH AREA</span>
          </Link>
        </div>

        <div className="navbar-menu">
          <div className="hidden md:flex space-x-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="nav-link"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="user-section hidden md:flex justify-between items-center space-x-4 pt-2">
            <div className="user-info">
              <span className="text-sm font-medium text-gray-700">
                {user?.role}: {user?.crewName}
              </span>
              <span className="session-time ml-3 text-xs text-gray-500">
                {formatTimeLeft()}
              </span>
            </div>
            <Button
              onClick={handleLogout}
              variant="secondary"
              size="sm"
            >
              Logout
            </Button>
          </div>

          <button
            className="hamburger-btn"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-menu md:hidden">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="mobile-nav-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-4 border-t border-gray-200">
            <div className="px-4 py-2">
              <span className="block text-sm text-gray-700">
                {user?.role}: {user?.crewName}
              </span>
              <span className="block text-xs text-gray-500 mt-1">
                {formatTimeLeft()}
              </span>
            </div>
            <Button
              onClick={handleLogout}
              variant="secondary"
              size="sm"
              fullWidth
              className="mt-2"
            >
              Logout
            </Button>
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar