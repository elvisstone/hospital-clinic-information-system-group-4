import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../../api/axios'
import Field from '../../components/Field'

const todayLocal = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  })

export default function AppointmentForm({ doctors, canPickPatient, onSubmit, onCancel }) {
  const [patients, setPatients] = useState([])
  const [slots, setSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [form, setForm] = useState({ patient: '', doctor: '', date: '', slot: '', reason: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!canPickPatient) return
    api
      .get('/patients')
      .then(({ data }) => setPatients(data))
      .catch(() => toast.error('Patients could not be loaded'))
  }, [canPickPatient])

  useEffect(() => {
    if (!form.doctor || !form.date) return
    let ignore = false
    setSlotsLoading(true)
    api
      .get(`/doctors/${form.doctor}/slots`, { params: { date: form.date } })
      .then(({ data }) => {
        if (!ignore) setSlots(data.slots)
      })
      .catch(() => {
        if (!ignore) toast.error('Available times could not be loaded')
      })
      .finally(() => {
        if (!ignore) setSlotsLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [form.doctor, form.date])

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'doctor' || name === 'date') {
      setSlots([])
      setForm({ ...form, [name]: value, slot: '' })
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if ((canPickPatient && !form.patient) || !form.doctor || !form.slot) {
      toast.error('Please fill in all required fields')
      return
    }

    const body = { doctor: form.doctor, date: form.slot }
    if (canPickPatient) body.patient = form.patient
    if (form.reason) body.reason = form.reason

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
      <h3>New Appointment</h3>

      {canPickPatient && (
        <Field label="Hasta">
          <select className="select" name="patient" value={form.patient} onChange={handleChange}>
            <option value="">Select patient</option>
            {patients.map((p) => (
              <option key={p._id} value={p._id}>
                {p.fullName} ({p.nationalId})
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Doktor">
        <select className="select" name="doctor" value={form.doctor} onChange={handleChange}>
          <option value="">Select doctor</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.fullName} - {d.specialty}
            </option>
          ))}
        </select>
      </Field>

      <div className="form-grid">
        <Field label="Tarih">
          <input
            className="input"
            type="date"
            name="date"
            min={todayLocal()}
            value={form.date}
            onChange={handleChange}
          />
        </Field>

        <Field label="Saat">
          <select
            className="select"
            name="slot"
            value={form.slot}
            onChange={handleChange}
            disabled={!form.doctor || !form.date}
          >
            <option value="">
              {!form.doctor || !form.date
                ? 'Select a doctor and date first'
                : slotsLoading
                ? 'Loading times...'
                : slots.length
                ? 'Select a time'
                : 'No available times for this day'}
            </option>
            {slots.map((s) => (
              <option key={s} value={s}>
                {formatTime(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Complaint / reason (optional)">
        <input className="input" name="reason" value={form.reason} onChange={handleChange} />
      </Field>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Book appointment'}
        </button>
      </div>
    </form>
  )
}