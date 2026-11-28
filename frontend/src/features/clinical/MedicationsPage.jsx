import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { FiPlus, FiEdit2, FiTrash2, FiSave, FiX, FiLoader } from 'react-icons/fi'
import Navbar from '../../components/Navbar'
import Modal from '../../components/Modal'
import Field from '../../components/Field'
import Badge from '../../components/Badge'
import {
  fetchMedications,
  createMedication,
  updateMedication,
  deleteMedication,
  clearClinicalError,
} from './clinicalSlice'

const forms = [
  ['tablet', 'Tablet'],
  ['capsule', 'Capsule'],
  ['syrup', 'Syrup'],
  ['injection', 'Injection'],
  ['cream', 'Cream/Gel'],
  ['drops', 'Drops'],
  ['inhaler', 'Inhaler'],
  ['other', 'Other'],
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

  return (
    <form onSubmit={handleSubmit}>
      <h3>{medication ? 'Edit Medication' : 'New Medication'}</h3>

      <div className="form-grid">
        <Field label="Medication name" className="full">
          <input className="input" name="name" value={data.name} onChange={handleChange} autoFocus />
        </Field>
        <Field label="Active ingredient" className="full">
          <input
            className="input"
            name="activeIngredient"
            value={data.activeIngredient}
            onChange={handleChange}
          />
        </Field>
        <Field label="Form">
          <select className="select" name="form" value={data.form} onChange={handleChange}>
            {forms.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Strength (e.g. 500 mg)">
          <input className="input" name="strength" value={data.strength} onChange={handleChange} />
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
    if (!window.confirm(`Delete ${medication.name}?`)) return
    try {
      await dispatch(deleteMedication(medication._id)).unwrap()
      toast.success('Medication deleted successfully')
    } catch {
      // The error toast is shown by the useEffect above
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="page-header">
          <div>
            <h2>Medication Catalog</h2>
            <p>{medications.length} medications</p>
          </div>
          <button className="btn btn-primary" onClick={() => setFormState({})}>
            <FiPlus /> New medication
          </button>
        </div>

        {formState && (
          <Modal onClose={() => setFormState(null)}>
            <MedicationForm
              key={formState.medication?._id || 'new'}
              medication={formState.medication}
              onSubmit={handleSave}
              onCancel={() => setFormState(null)}
            />
          </Modal>
        )}

        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Active Ingredient</th>
                <th>Form</th>
                <th>Strength</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {medications.map((m) => (
                <tr key={m._id}>
                  <td>
                    <strong>{m.name}</strong>
                  </td>
                  <td>{m.activeIngredient}</td>
                  <td>{m.form && <Badge tone="info">{formLabel[m.form]}</Badge>}</td>
                  <td>{m.strength}</td>
                  <td>
                    <div className="actions">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setFormState({ medication: m })}
                      >
                        <FiEdit2 /> Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m)}>
                        <FiTrash2 /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {medications.length === 0 && (
                <tr>
                  <td colSpan="5" className="empty">
                    No medications found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </>
  )
}
