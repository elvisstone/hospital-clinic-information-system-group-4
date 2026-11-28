import { useState } from 'react'
import toast from 'react-hot-toast'
import Field from '../../components/Field'

const emptyForm = {
  fullName: '',
  nationalId: '',
  birthDate: '',
  gender: 'male',
  phone: '',
  bloodType: '',
  allergies: '',
}

const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-']

export default function PatientForm({ patient, onSubmit, onCancel, restricted = false }) {
  const [form, setForm] = useState(
    patient
      ? {
          ...emptyForm,
          ...patient,
          birthDate: patient.birthDate ? patient.birthDate.slice(0, 10) : '',
        }
      : emptyForm
  )
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    // Boş alanları gönderme (enum alanlarında boş string hata verir)
    const body = Object.fromEntries(
      Object.entries({
        fullName: form.fullName,
        nationalId: form.nationalId,
        birthDate: form.birthDate,
        gender: form.gender,
        phone: form.phone,
        bloodType: form.bloodType,
        allergies: form.allergies,
      }).filter(([, v]) => v !== '')
    )

    try {
      await onSubmit(body)
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{patient ? 'Hasta Güncelle' : 'Yeni Hasta'}</h3>

      {restricted && (
        <div className="form-hint">Sadece telefon ve alerji bilgilerini güncelleyebilirsin.</div>
      )}

      <div className="form-grid">
        <Field label="Ad Soyad" className="full">
          <input className="input" name="fullName" value={form.fullName} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="TC Kimlik No">
          <input className="input" name="nationalId" value={form.nationalId} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="Doğum tarihi">
          <input className="input" type="date" name="birthDate" value={form.birthDate} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="Cinsiyet">
          <select className="select" name="gender" value={form.gender} onChange={handleChange} disabled={restricted}>
            <option value="male">Erkek</option>
            <option value="female">Kadın</option>
            <option value="other">Diğer</option>
          </select>
        </Field>
        <Field label="Kan grubu">
          <select className="select" name="bloodType" value={form.bloodType} onChange={handleChange} disabled={restricted}>
            <option value="">Seçin</option>
            {bloodTypes.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Telefon">
          <input className="input" name="phone" value={form.phone} onChange={handleChange} />
        </Field>
        <Field label="Alerjiler">
          <input className="input" name="allergies" value={form.allergies} onChange={handleChange} />
        </Field>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          İptal
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
      </div>
    </form>
  )
}