import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import Navbar from '../../components/Navbar'
import Modal from '../../components/Modal'
import Badge from '../../components/Badge'
import {
  fetchPatients,
  createPatient,
  updatePatient,
  deletePatient,
  clearError,
} from './patientsSlice'
import PatientForm from './PatientForm'

const genderLabels = { male: 'Erkek', female: 'Kadın', other: 'Diğer' }

export default function PatientsPage() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const { items, loading, error } = useSelector((state) => state.patients)

  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)

  const isAdmin = user?.role === 'admin'
  const isPatient = user?.role === 'patient'
  const isDoctor = user?.role === 'doctor'
  const canAdd = isAdmin || user?.role === 'receptionist'
  const canEdit = isAdmin || isDoctor || isPatient

  // Arama kutusu değişince kısa bir gecikmeyle listeyi yenile
  useEffect(() => {
    const t = setTimeout(() => dispatch(fetchPatients(search)), 300)
    return () => clearTimeout(t)
  }, [search, dispatch])

  // Liste ve silme hatalarını pop-up olarak göster
  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearError())
    }
  }, [error, dispatch])

  const openAdd = () => {
    setEditing(null)
    setShowForm(true)
  }

  const openEdit = (patient) => {
    setEditing(patient)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
  }

  const handleSubmit = async (body) => {
    if (editing) {
      await dispatch(updatePatient({ id: editing._id, ...body })).unwrap()
      toast.success('Patient updated successfully')
    } else {
      await dispatch(createPatient(body)).unwrap()
      toast.success('Patient added successfully')
    }
    closeForm()
  }

  const handleDelete = async (patient) => {
    if (!window.confirm(`${patient.fullName} silinsin mi?`)) return
    try {
      await dispatch(deletePatient(patient._id)).unwrap()
      toast.success('Patient deleted successfully')
    } catch {
      // Hata bildirimi yukarıdaki useEffect tarafından gösteriliyor
    }
  }

  const title = isPatient ? 'Profilim' : isDoctor ? 'Hastalarım' : 'Hastalar'

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="page-header">
          <div>
            <h2>{title}</h2>
            {!isPatient && <p>{items.length} kayıt</p>}
          </div>

          {!isPatient && (
            <div className="toolbar">
              <input
                className="input"
                style={{ width: 260 }}
                placeholder="Ad veya TC ile ara"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {canAdd && (
                <button className="btn btn-primary" onClick={openAdd}>
                  + Yeni hasta
                </button>
              )}
            </div>
          )}
        </div>

        {showForm && (
          <Modal onClose={closeForm}>
            <PatientForm
              key={editing?._id || 'new'}
              patient={editing}
              restricted={isPatient}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </Modal>
        )}

        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Ad Soyad</th>
                <th>TC No</th>
                <th>Doğum Tarihi</th>
                <th>Cinsiyet</th>
                <th>Telefon</th>
                <th>Kan Grubu</th>
                <th>Alerjiler</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.fullName}</strong>
                  </td>
                  <td>{p.nationalId}</td>
                  <td>{p.birthDate?.slice(0, 10)}</td>
                  <td>{genderLabels[p.gender]}</td>
                  <td>{p.phone}</td>
                  <td>{p.bloodType && <Badge tone="danger">{p.bloodType}</Badge>}</td>
                  <td>{p.allergies}</td>
                  <td>
                    <div className="actions">
                      {canEdit && (
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>
                          Düzenle
                        </button>
                      )}
                      {isAdmin && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p)}>
                          Sil
                        </button>
                      )}
                      {!canEdit && !isAdmin && <span>-</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty">
                    Yükleniyor...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty">
                    Kayıt bulunamadı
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