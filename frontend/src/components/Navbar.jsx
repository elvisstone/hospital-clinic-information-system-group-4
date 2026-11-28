import { NavLink } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { MdLocalHospital } from 'react-icons/md'
import { FiUsers, FiUser, FiCalendar, FiClipboard, FiPackage, FiLogOut } from 'react-icons/fi'
import { logout } from '../features/auth/authSlice'
import Badge from './Badge'

const roleLabels = {
  admin: 'Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  patient: 'Patient',
}

export default function Navbar() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const role = user?.role

  const patientsLabel =
    role === 'patient' ? 'My Profile' : role === 'doctor' ? 'My Patients' : 'Patients'
  const appointmentsLabel =
    role === 'admin' || role === 'receptionist' ? 'Appointments' : 'My Appointments'
  const recordsLabel = role === 'patient' ? 'My Visits' : 'Medical Records'
  const canSeeRecords = role === 'admin' || role === 'doctor' || role === 'patient'

  const handleLogout = () => {
    dispatch(logout())
    toast.success('Logged out successfully')
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <MdLocalHospital /> HCIS
        </div>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link">
            {role === 'patient' ? <FiUser /> : <FiUsers />}
            {patientsLabel}
          </NavLink>
          <NavLink to="/appointments" className="nav-link">
            <FiCalendar />
            {appointmentsLabel}
          </NavLink>
          {canSeeRecords && (
            <NavLink to="/records" className="nav-link">
              <FiClipboard />
              {recordsLabel}
            </NavLink>
          )}
          {role === 'admin' && (
            <NavLink to="/medications" className="nav-link">
              <FiPackage />
              Medications
            </NavLink>
          )}
        </nav>

        <div className="user-box">
          <span className="user-name">{user?.fullName}</span>
          <Badge tone="info">{roleLabels[role]}</Badge>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            <FiLogOut />
            Log out
          </button>
        </div>
      </div>
    </header>
  )
}