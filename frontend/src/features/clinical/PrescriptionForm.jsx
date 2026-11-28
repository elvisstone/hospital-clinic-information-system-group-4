import { useState } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiTrash2, FiSave, FiX, FiLoader } from 'react-icons/fi'

const emptyItem = { medication: '', dose: '', frequency: '', duration: '' }

export default function PrescriptionForm({ prescription, medications, onSubmit, onCancel }) {
  const [items, setItems] = useState(
    prescription
      ? prescription.items.map((i) => ({
          medication: i.medication?._id || '',
          dose: i.dose || '',
          frequency: i.frequency || '',
          duration: i.duration || '',
        }))
      : [{ ...emptyItem }]
  )
  const [notes, setNotes] = useState(prescription?.notes || '')
  const [saving, setSaving] = useState(false)

  const updateItem = (index, field, value) =>
    setItems(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)))

  const addItem = () => setItems([...items, { ...emptyItem }])
  const removeItem = (index) => setItems(items.filter((_, i) => i !== index))

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (items.length === 0 || items.some((i) => !i.medication || !i.dose.trim())) {
      toast.error('Each medication needs a selection and a dose')
      return
    }

    setSaving(true)
    try {
      await onSubmit({ items, notes })
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{prescription ? 'Edit Prescription' : 'New Prescription'}</h3>

      <p className="section-title">Medications</p>
      {items.map((item, index) => (
        <div key={index} className="rx-row">
          <select
            className="select"
            value={item.medication}
            onChange={(e) => updateItem(index, 'medication', e.target.value)}
          >
            <option value="">Select medication</option>
            {medications.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
                {m.strength ? ` (${m.strength})` : ''}
              </option>
            ))}
          </select>
          <input
            className="input"
            placeholder="Dose (1 tablet)"
            value={item.dose}
            onChange={(e) => updateItem(index, 'dose', e.target.value)}
          />
          <input
            className="input"
            placeholder="Frequency (twice daily)"
            value={item.frequency}
            onChange={(e) => updateItem(index, 'frequency', e.target.value)}
          />
          <input
            className="input"
            placeholder="Duration (7 days)"
            value={item.duration}
            onChange={(e) => updateItem(index, 'duration', e.target.value)}
          />
          {items.length > 1 ? (
            <button
              type="button"
              className="btn btn-danger btn-icon"
              onClick={() => removeItem(index)}
              title="Remove medication"
              aria-label="Remove medication"
            >
              <FiTrash2 />
            </button>
          ) : (
            <span />
          )}
        </div>
      ))}

      <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
        <FiPlus /> Add medication
      </button>

      <p className="section-title" style={{ marginTop: 20 }}>
        Note
      </p>
      <input
        className="input"
        placeholder="Prescription note (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <div className="form-actions" style={{ marginTop: 20 }}>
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
