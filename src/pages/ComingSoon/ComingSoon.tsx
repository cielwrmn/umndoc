// pages/ComingSoon.tsx
import React, { useEffect, useState } from 'react'
import './ComingSoon.scss'
import { Link } from 'react-router-dom'

const ComingSoon: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  })

  useEffect(() => {
    const target = new Date(2026, 11, 31, 0, 0, 0).getTime()

    const interval = setInterval(() => {
      const now = new Date().getTime()
      const diff = target - now

      if (diff <= 0) {
        clearInterval(interval)
        setTimeLeft({
          days: '00',
          hours: '00',
          minutes: '00',
          seconds: '00',
        })
        return
      }

      const d = Math.floor(diff / (1000 * 60 * 60 * 24))
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24)
      const m = Math.floor((diff / (1000 * 60)) % 60)
      const s = Math.floor((diff / 1000) % 60)

      setTimeLeft({
        days: String(d).padStart(2, '0'),
        hours: String(h).padStart(2, '0'),
        minutes: String(m).padStart(2, '0'),
        seconds: String(s).padStart(2, '0'),
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className='coming-soon'>
      {/* Background Elements */}
      <div className='background-elements'>
        <div className='circle circle-1'></div>
        <div className='circle circle-2'></div>
        <div className='circle circle-3'></div>
      </div>

      <div className='container'>
        {/* Logo Section */}
        <div className='logo-section'>
          <div className='umn-logo'>
            <span className='umn-text'>UMN</span>
            <span className='doc-text'>PORTAL</span>
          </div>
          <h1 className='subtitle'>Documentation Portal</h1>
        </div>

        {/* Main Content */}
        <main className='main-content'>
          <h1 className='title'>
            <span className='title-part-1'>Portal Dokumentasi</span>
            <span className='title-part-2'>Universitas Multimedia Nusantara</span>
          </h1>

          <p className='description'>
            Portal dokumentasi resmi UMN untuk seluruh hasil dokumentasi UMN
          </p>

          {/* 🔥 COUNTDOWN BARU */}
          <div className='countdown-modern'>
            <div className='time-box'>
              <span>{timeLeft.days}</span>
              <small>Hari</small>
            </div>

            <div className='separator'>:</div>

            <div className='time-box'>
              <span>{timeLeft.hours}</span>
              <small>Jam</small>
            </div>

            <div className='separator'>:</div>

            <div className='time-box'>
              <span>{timeLeft.minutes}</span>
              <small>Menit</small>
            </div>

            <div className='separator'>:</div>

            <div className='time-box'>
              <span>{timeLeft.seconds}</span>
              <small>Detik</small>
            </div>
          </div>

          {/* Admin Access Button */}
          {/* <div className='admin-access'>
            <p className='admin-text'>Akses Admin BPH UMNDoc</p>
            <Link to='/umndoc/login' className='admin-button'>
              Masuk ke Dashboard
              <span className='arrow'>→</span>
            </Link>
          </div> */}

          {/* Features Preview */}
          {/* <div className='features'>
            <h3 className='features-title'>Fitur yang akan Hadir</h3>
            <div className='features-grid'>
              <div className='feature-card'>
                <div className='feature-icon'>📋</div>
                <h4 className='feature-title'>Management Tugas</h4>
                <p className='feature-desc'>Penugasan dan tracking tugas BPH</p>
              </div>
              <div className='feature-card'>
                <div className='feature-icon'>👥</div>
                <h4 className='feature-title'>Data Crew</h4>
                <p className='feature-desc'>Database crew dan anggota BPH</p>
              </div>
              <div className='feature-card'>
                <div className='feature-icon'>📊</div>
                <h4 className='feature-title'>Analytics</h4>
                <p className='feature-desc'>Statistik dan laporan kinerja</p>
              </div>
              <div className='feature-card'>
                <div className='feature-icon'>🔒</div>
                <h4 className='feature-title'>Security</h4>
                <p className='feature-desc'>Sistem keamanan terenkripsi</p>
              </div>
            </div>
          </div> */}
        </main>

        {/* Footer */}
        <footer className='footer'>
          <div className='footer-content'>
            <p className='copyright'>
              © 2024 Universitas Multimedia Nusantara. Hak Cipta Dilindungi.
            </p>
            <div className='footer-links'>
              <a href='https://umn.ac.id' target='_blank' rel='noopener noreferrer'>
                Website UMN
              </a>
              <a href='mailto:dokumentasi@umn.ac.id'>Kontak Kami</a>
              <a href='#privacy'>Kebijakan Privasi</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default ComingSoon