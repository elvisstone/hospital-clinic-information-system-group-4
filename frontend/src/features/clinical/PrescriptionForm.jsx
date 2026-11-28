import { useState } from 'react'
import toast from 'react-hot-toast'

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
    <form
      onSubmit={handleSubmit}
      style={{ border: '1px solid #ccc', padding: 16, marginBottom: 16, maxWidth: 640 }}
    >
      <h3>{prescription ? 'Reçeteyi Düzenle' : 'Yeni Reçete'}</h3>

      {items.map((item, index) => (
        <div key={index} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <select
            value={item.medication}
            onChange={(e) => updateItem(index, 'medication', e.target.value)}
            style={{ flex: 2 }}
          >
            <option value="">İlaç seçin</option>
            {medications.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
                {m.strength ? ` (${m.strength})` : ''}
              </option>
            ))}
          </select>
          <input
            placeholder="Doz (1 tablet)"
            value={item.dose}
            onChange={(e) => updateItem(index, 'dose', e.target.value)}
            style={{ flex: 1 }}
          />
          <input
            placeholder="Sıklık (günde 2)"
            value={item.frequency}
            onChange={(e) => updateItem(index, 'frequency', e.target.value)}
            style={{ flex: 1 }}
          />
          <input
            placeholder="Süre (7 gün)"
            value={item.duration}
            onChange={(e) => updateItem(index, 'duration', e.target.value)}
            style={{ flex: 1 }}
          />
          {items.length > 1 && (
            <button type="button" onClick={() => removeItem(index)}>
              Sil
            </button>
          )}
        </div>
      ))}

      <button type="button" onClick={addItem} style={{ marginBottom: 8 }}>
        + İlaç ekle
      </button>

      <input
        placeholder="Reçete notu (opsiyonel)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
      />

      <button type="submit" disabled={saving}>
        {saving ? 'Kaydediliyor...' : 'Kaydet'}
      </button>{' '}
      <button type="button" onClick={onCancel}>
        İptal
      </button>
    </form>
  )
}