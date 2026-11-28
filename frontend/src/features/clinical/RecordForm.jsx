import { useState } from 'react'
import toast from 'react-hot-toast'

const str = (v) => (v === undefined || v === null ? '' : String(v))

const formatDate = (value) =>
  new Date(value).toLocaleString('tr-TR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  })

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
        const ranges = {
      systolic: [50, 260, 'Systolic pressure'],
      diastolic: [30, 160, 'Diastolic pressure'],
      temperature: [30, 45, 'Temperature'],
      pulse: [20, 250, 'Pulse'],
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

  const fieldStyle = { display: 'block', width: '100%', marginBottom: 8 }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ border: '1px solid #ccc', padding: 16, marginBottom: 16, maxWidth: 480 }}
    >
      <h3>{record ? 'Muayene Kaydını Düzenle' : 'Yeni Muayene Kaydı'}</h3>

      {!record && (
        <select name="appointment" value={form.appointment} onChange={handleChange} style={fieldStyle}>
          <option value="">Randevu seçin</option>
          {appointments.map((a) => (
            <option key={a._id} value={a._id}>
              {formatDate(a.date)} - {a.patient?.fullName}
            </option>
          ))}
        </select>
      )}

      <textarea
        name="complaint"
        placeholder="Şikayet"
        value={form.complaint}
        onChange={handleChange}
        rows={2}
        style={fieldStyle}
      />
      <input
        name="diagnosis"
        placeholder="Teşhis"
        value={form.diagnosis}
        onChange={handleChange}
        style={fieldStyle}
      />
      <input
        name="icd10Code"
        placeholder="ICD-10 kodu (örn. I10, J45.0)"
        value={form.icd10Code}
        onChange={handleChange}
        style={fieldStyle}
      />
      <textarea
        name="notes"
        placeholder="Muayene notu"
        value={form.notes}
        onChange={handleChange}
        rows={3}
        style={fieldStyle}
      />

      <p style={{ margin: '8px 0 4px' }}>Vital bulgular</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input type="number" name="systolic" placeholder="Büyük tansiyon" value={form.systolic} onChange={handleChange} style={{ width: '25%' }} />
        <input type="number" name="diastolic" placeholder="Küçük tansiyon" value={form.diastolic} onChange={handleChange} style={{ width: '25%' }} />
        <input type="number" step="0.1" name="temperature" placeholder="Ateş °C" value={form.temperature} onChange={handleChange} style={{ width: '25%' }} />
        <input type="number" name="pulse" placeholder="Nabız" value={form.pulse} onChange={handleChange} style={{ width: '25%' }} />
      </div>

      <button type="submit" disabled={saving}>
        {saving ? 'Kaydediliyor...' : 'Kaydet'}
      </button>{' '}
      <button type="button" onClick={onCancel}>
        İptal
      </button>
    </form>
  )
}