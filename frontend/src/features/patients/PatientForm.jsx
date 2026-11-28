import { useState } from 'react'
import toast from 'react-hot-toast'
import { FiSave, FiX, FiLoader } from 'react-icons/fi'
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

    // Do not send empty fields (an empty string fails enum validation)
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
      <h3>{patient ? 'Update Patient' : 'New Patient'}</h3>

      {restricted && (
        <div className="form-hint">You can only update your phone number and allergies.</div>
      )}

      <div className="form-grid">
        <Field label="Full name" className="full">
          <input className="input" name="fullName" value={form.fullName} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="National ID">
          <input className="input" name="nationalId" value={form.nationalId} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="Date of birth">
          <input className="input" type="date" name="birthDate" value={form.birthDate} onChange={handleChange} disabled={restricted} />
        </Field>
        <Field label="Gender">
          <select className="select" name="gender" value={form.gender} onChange={handleChange} disabled={restricted}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Blood type">
          <select className="select" name="bloodType" value={form.bloodType} onChange={handleChange} disabled={restricted}>
            <option value="">Select</option>
            {bloodTypes.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Phone">
          <input className="input" name="phone" value={form.phone} onChange={handleChange} />
        </Field>
        <Field label="Allergies">
          <input className="input" name="allergies" value={form.allergies} onChange={handleChange} />
        </Field>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          <FiX /> Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? <FiLoader className="spin" /> : <FiSave />}
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}