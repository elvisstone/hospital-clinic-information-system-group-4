import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import Navbar from '../../components/Navbar'
import {
  fetchMedications,
  createMedication,
  updateMedication,
  deleteMedication,
  clearClinicalError,
} from './clinicalSlice'

const forms = [
  ['tablet', 'Tablet'],
  ['capsule', 'Kapsül'],
  ['syrup', 'Şurup'],
  ['injection', 'Enjeksiyon'],
  ['cream', 'Krem/Jel'],
  ['drops', 'Damla'],
  ['inhaler', 'İnhaler'],
  ['other', 'Diğer'],
]
const formLabel = Object.fromEntries(forms)

function MedicationForm({ medication, onSubmit, onCancel }) {
  const [data, setData] = useState({
    name: medication?.name || '',
    activeIngredient: medication?.activeIngredient || '',
    form: medication?.form || 'tablet',
    strength: medication?.strength || '',
  })
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => setData({ ...data, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!data.name.trim()) {
      toast.error('Medication name is required')
      return
    }
    setSaving(true)
    try {
      await onSubmit(data)
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Something went wrong')
      setSaving(false)
    }
  }

  const fieldStyle = { display: 'block', width: '100%', marginBottom: 8 }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ border: '1px solid #ccc', padding: 16, marginBottom: 16, maxWidth: 400 }}
    >
      <h3>{medication ? 'İlacı Düzenle' : 'Yeni İlaç'}</h3>
      <input name="name" placeholder="İlaç adı" value={data.name} onChange={handleChange} style={fieldStyle} />
      <input name="activeIngredient" placeholder="Etken madde" value={data.activeIngredient} onChange={handleChange} style={fieldStyle} />
      <select name="form" value={data.form} onChange={handleChange} style={fieldStyle}>
        {forms.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input name="strength" placeholder="Güç (500 mg)" value={data.strength} onChange={handleChange} style={fieldStyle} />
      <button type="submit" disabled={saving}>
        {saving ? 'Kaydediliyor...' : 'Kaydet'}
      </button>{' '}
      <button type="button" onClick={onCancel}>
        İptal
      </button>
    </form>
  )
}

export default function MedicationsPage() {
  const dispatch = useDispatch()
  const { medications, error } = useSelector((state) => state.clinical)
  const [formState, setFormState] = useState(null) // { medication? }

  useEffect(() => {
    dispatch(fetchMedications())
  }, [dispatch])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearClinicalError())
    }
  }, [error, dispatch])

  const handleSave = async (data) => {
    if (formState.medication) {
      await dispatch(updateMedication({ id: formState.medication._id, ...data })).unwrap()
      toast.success('Medication updated successfully')
    } else {
      await dispatch(createMedication(data)).unwrap()
      toast.success('Medication added successfully')
    }
    setFormState(null)
  }

  const handleDelete = async (medication) => {
    if (!window.confirm(`${medication.name} silinsin mi?`)) return
    try {
      await dispatch(deleteMedication(medication._id)).unwrap()
      toast.success('Medication deleted successfully')
    } catch {
      // Hata bildirimi yukarıdaki useEffect tarafından gösteriliyor
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <Navbar />
      <h2>İlaç Kataloğu</h2>

      {!formState && (
        <div style={{ marginBottom: 16 }}>
          <button onClick={() => setFormState({})}>Yeni ilaç</button>
        </div>
      )}

      {formState && (
        <MedicationForm
          key={formState.medication?._id || 'new'}
          medication={formState.medication}
          onSubmit={handleSave}
          onCancel={() => setFormState(null)}
        />
      )}

      <table border="1" cellPadding="6" style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr>
            <th>Ad</th>
            <th>Etken madde</th>
            <th>Form</th>
            <th>Güç</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {medications.map((m) => (
            <tr key={m._id}>
              <td>{m.name}</td>
              <td>{m.activeIngredient}</td>
              <td>{formLabel[m.form]}</td>
              <td>{m.strength}</td>
              <td>
                <button onClick={() => setFormState({ medication: m })}>Düzenle</button>
                <button onClick={() => handleDelete(m)} style={{ marginLeft: 4 }}>
                  Sil
                </button>
              </td>
            </tr>
          ))}
          {medications.length === 0 && (
            <tr>
              <td colSpan="5" style={{ textAlign: 'center' }}>
                İlaç bulunamadı
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}