import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { MdLocalHospital } from 'react-icons/md'
import { FiUserPlus, FiLoader } from 'react-icons/fi'
import Field from '../../components/Field'
import { register } from './authSlice'

const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-']

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    nationalId: '',
    birthDate: '',
    gender: 'male',
    phone: '',
    bloodType: '',
    allergies: '',
    username: '',
    password: '',
    confirmPassword: '',
  })
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading } = useSelector((state) => state.auth)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    const { confirmPassword, ...rest } = form
    const body = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== ''))

    const result = await dispatch(register(body))

    if (register.fulfilled.match(result)) {
      toast.success('Registered successfully, you can now log in')
      navigate('/login')
    } else {
      toast.error(result.payload || 'Registration failed')
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card wide">
        <div className="auth-brand">
          <div className="logo">
            <MdLocalHospital />
          </div>
          <h1>Patient Registration</h1>
          <p>Enter your details to create an account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <p className="section-title">Personal information</p>
          <div className="form-grid">
            <Field label="Full name" className="full">
              <input className="input" name="fullName" value={form.fullName} onChange={handleChange} />
            </Field>
            <Field label="National ID">
              <input className="input" name="nationalId" value={form.nationalId} onChange={handleChange} />
            </Field>
            <Field label="Date of birth">
              <input className="input" type="date" name="birthDate" value={form.birthDate} onChange={handleChange} />
            </Field>
            <Field label="Gender">
              <select className="select" name="gender" value={form.gender} onChange={handleChange}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Phone (optional)">
              <input className="input" name="phone" value={form.phone} onChange={handleChange} />
            </Field>
            <Field label="Blood type (optional)">
              <select className="select" name="bloodType" value={form.bloodType} onChange={handleChange}>
                <option value="">Select</option>
                {bloodTypes.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Allergies (optional)">
              <input className="input" name="allergies" value={form.allergies} onChange={handleChange} />
            </Field>
          </div>

          <p className="section-title">Account information</p>
          <div className="form-grid">
            <Field label="Username" className="full">
              <input className="input" name="username" value={form.username} onChange={handleChange} />
            </Field>
            <Field label="Password (at least 6 characters)">
              <input className="input" type="password" name="password" value={form.password} onChange={handleChange} />
            </Field>
            <Field label="Confirm password">
              <input
                className="input"
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
              />
            </Field>
          </div>

          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? <FiLoader className="spin" /> : <FiUserPlus />}
            {loading ? 'Saving...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}