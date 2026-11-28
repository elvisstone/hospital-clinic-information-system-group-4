import { NavLink } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { logout } from '../features/auth/authSlice'
import Badge from './Badge'

const roleLabels = {
  admin: 'Administator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  patient: 'Patient',
}

export default function Navbar() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const role = user?.role

  const patientsLabel =
    role === 'patient' ? 'Profilim' : role === 'doctor' ? 'Hastalarım' : 'Hastalar'
  const appointmentsLabel =
    role === 'admin' || role === 'receptionist' ? 'Randevular' : 'Randevularım'
  const recordsLabel = role === 'patient' ? 'Muayenelerim' : 'Muayene Kayıtları'
  const canSeeRecords = role === 'admin' || role === 'doctor' || role === 'patient'

  const handleLogout = () => {
    dispatch(logout())
    toast.success('Logged out successfully')
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span>🏥</span> HCIS
        </div>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link">
            {patientsLabel}
          </NavLink>
          <NavLink to="/appointments" className="nav-link">
            {appointmentsLabel}
          </NavLink>
          {canSeeRecords && (
            <NavLink to="/records" className="nav-link">
              {recordsLabel}
            </NavLink>
          )}
          {role === 'admin' && (
            <NavLink to="/medications" className="nav-link">
              İlaçlar
            </NavLink>
          )}
        </nav>

        <div className="user-box">
          <span className="user-name">{user?.fullName}</span>
          <Badge tone="info">{roleLabels[role]}</Badge>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Çıkış yap
          </button>
        </div>
      </div>
    </header>
  )
}