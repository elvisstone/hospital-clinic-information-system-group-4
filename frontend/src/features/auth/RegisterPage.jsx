import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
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
    // Boş alanları gönderme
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
          <div className="logo">🏥</div>
          <h1>Hasta Kaydı</h1>
          <p>Bilgilerini gir, hesabını oluştur</p>
        </div>

        <form onSubmit={handleSubmit}>
          <p className="section-title">Kişisel bilgiler</p>
          <div className="form-grid">
            <Field label="Ad Soyad" className="full">
              <input className="input" name="fullName" value={form.fullName} onChange={handleChange} />
            </Field>
            <Field label="TC Kimlik No">
              <input className="input" name="nationalId" value={form.nationalId} onChange={handleChange} />
            </Field>
            <Field label="Doğum tarihi">
              <input className="input" type="date" name="birthDate" value={form.birthDate} onChange={handleChange} />
            </Field>
            <Field label="Cinsiyet">
              <select className="select" name="gender" value={form.gender} onChange={handleChange}>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
                <option value="other">Diğer</option>
              </select>
            </Field>
            <Field label="Telefon (opsiyonel)">
              <input className="input" name="phone" value={form.phone} onChange={handleChange} />
            </Field>
            <Field label="Kan grubu (opsiyonel)">
              <select className="select" name="bloodType" value={form.bloodType} onChange={handleChange}>
                <option value="">Seçin</option>
                {bloodTypes.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Alerjiler (opsiyonel)">
              <input className="input" name="allergies" value={form.allergies} onChange={handleChange} />
            </Field>
          </div>

          <p className="section-title">Hesap bilgileri</p>
          <div className="form-grid">
            <Field label="Kullanıcı adı" className="full">
              <input className="input" name="username" value={form.username} onChange={handleChange} />
            </Field>
            <Field label="Şifre (en az 6 karakter)">
              <input className="input" type="password" name="password" value={form.password} onChange={handleChange} />
            </Field>
            <Field label="Şifre tekrar">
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
            {loading ? 'Kaydediliyor...' : 'Kayıt ol'}
          </button>
        </form>

        <p className="auth-footer">
          Zaten hesabın var mı? <Link to="/login">Giriş yap</Link>
        </p>
      </div>
    </div>
  )
}