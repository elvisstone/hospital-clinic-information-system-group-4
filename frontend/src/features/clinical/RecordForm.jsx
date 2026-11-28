import { useState } from 'react'
import toast from 'react-hot-toast'
import { FiSave, FiX, FiLoader } from 'react-icons/fi'
import Field from '../../components/Field'

const str = (v) => (v === undefined || v === null ? '' : String(v))

const formatDate = (value) =>
  new Date(value).toLocaleString('en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  })

const ranges = {
  systolic: [50, 260, 'Systolic pressure'],
  diastolic: [30, 160, 'Diastolic pressure'],
  temperature: [30, 45, 'Temperature'],
  pulse: [20, 250, 'Pulse'],
}

export default function RecordForm({ record, appointments = [], onSubmit, onCancel }) {
  const vitals = record?.vitals || {}
  const [form, setForm] = useState({
    appointment: '',
    complaint: record?.complaint || '',
    diagnosis: record?.diagnosis || '',
    icd10Code: record?.icd10Code || '',
    notes: record?.notes || '',
    systolic: str(vitals.systolic),
    diastolic: str(vitals.diastolic),
    temperature: str(vitals.temperature),
    pulse: str(vitals.pulse),
  })
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!record && !form.appointment) {
      toast.error('Please select an appointment')
      return
    }
    if (!form.complaint.trim()) {
      toast.error('Complaint is required')
      return
    }

    const vitalsBody = {}
    for (const key of ['systolic', 'diastolic', 'temperature', 'pulse']) {
      if (form[key] !== '') vitalsBody[key] = Number(form[key])
    }

    for (const [key, [min, max, label]] of Object.entries(ranges)) {
      const value = vitalsBody[key]
      if (value !== undefined && (Number.isNaN(value) || value < min || value > max)) {
        toast.error(`${label} must be between ${min} and ${max}`)
        return
      }
    }
    if (vitalsBody.systolic && vitalsBody.diastolic && vitalsBody.diastolic >= vitalsBody.systolic) {
      toast.error('Diastolic pressure must be lower than systolic pressure')
      return
    }

    const body = {
      complaint: form.complaint,
      diagnosis: form.diagnosis,
      notes: form.notes,
      vitals: vitalsBody,
    }
    if (form.icd10Code) body.icd10Code = form.icd10Code
    if (!record) body.appointment = form.appointment

    setSaving(true)
    try {
      await onSubmit(body)
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{record ? 'Edit Medical Record' : 'New Medical Record'}</h3>

      {!record && (
        <Field label="Appointment">
          <select className="select" name="appointment" value={form.appointment} onChange={handleChange}>
            <option value="">Select appointment</option>
            {appointments.map((a) => (
              <option key={a._id} value={a._id}>
                {formatDate(a.date)} - {a.patient?.fullName}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Complaint">
        <textarea className="textarea" name="complaint" value={form.complaint} onChange={handleChange} rows={2} />
      </Field>

      <div className="form-grid">
        <Field label="Diagnosis">
          <input className="input" name="diagnosis" value={form.diagnosis} onChange={handleChange} />
        </Field>
        <Field label="ICD-10 code (e.g. I10, J45.0)">
          <input className="input" name="icd10Code" value={form.icd10Code} onChange={handleChange} />
        </Field>
      </div>

      <Field label="Examination notes">
        <textarea className="textarea" name="notes" value={form.notes} onChange={handleChange} rows={3} />
      </Field>

      <p className="section-title">Vital signs</p>
      <div className="vitals-grid">
        <Field label="Systolic pressure">
          <input className="input" type="number" name="systolic" value={form.systolic} onChange={handleChange} />
        </Field>
        <Field label="Diastolic pressure">
          <input className="input" type="number" name="diastolic" value={form.diastolic} onChange={handleChange} />
        </Field>
        <Field label="Temperature (°C)">
          <input className="input" type="number" step="0.1" name="temperature" value={form.temperature} onChange={handleChange} />
        </Field>
        <Field label="Pulse">
          <input className="input" type="number" name="pulse" value={form.pulse} onChange={handleChange} />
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
