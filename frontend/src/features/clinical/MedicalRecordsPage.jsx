import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import Navbar from '../../components/Navbar'
import RecordForm from './RecordForm'
import PrescriptionForm from './PrescriptionForm'
import { fetchAppointments } from '../appointments/appointmentsSlice'
import {
  fetchRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  fetchPrescriptions,
  createPrescription,
  updatePrescription,
  fetchMedications,
  clearClinicalError,
} from './clinicalSlice'

const formatDate = (value) =>
  new Date(value).toLocaleString('tr-TR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  })

const formLabels = {
  tablet: 'Tablet',
  capsule: 'Kapsül',
  syrup: 'Şurup',
  injection: 'Enjeksiyon',
  cream: 'Krem/Jel',
  drops: 'Damla',
  inhaler: 'İnhaler',
  other: 'Diğer',
}

export default function MedicalRecordsPage() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const { records, prescriptions, medications, error } = useSelector((state) => state.clinical)
  const appointments = useSelector((state) => state.appointments.items)

  const [recordForm, setRecordForm] = useState(null) // { record? }
  const [rxForm, setRxForm] = useState(null) // { record, prescription? }

  const role = user?.role
  const isDoctor = role === 'doctor'
  const isAdmin = role === 'admin'
  const isPatient = role === 'patient'

  useEffect(() => {
    dispatch(fetchRecords())
    dispatch(fetchPrescriptions())
    if (isDoctor) {
      dispatch(fetchMedications())
      dispatch(fetchAppointments())
    }
  }, [dispatch, isDoctor])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearClinicalError())
    }
  }, [error, dispatch])

  const prescriptionByRecord = Object.fromEntries(prescriptions.map((p) => [p.medicalRecord, p]))

  // Muayene kaydı yazılabilecek randevular: kaydı olmayan, iptal edilmemiş
  const recordedAppointments = new Set(records.map((r) => r.appointment?._id))
  const eligibleAppointments = appointments.filter(
    (a) =>
      ['scheduled', 'in-progress', 'completed'].includes(a.status) && !recordedAppointments.has(a._id)
  )

  const handleSaveRecord = async (body) => {
    if (recordForm.record) {
      await dispatch(updateRecord({ id: recordForm.record._id, ...body })).unwrap()
      toast.success('Medical record updated successfully')
    } else {
      await dispatch(createRecord(body)).unwrap()
      toast.success('Medical record added successfully')
    }
    setRecordForm(null)
  }

  const handleSavePrescription = async (body) => {
    if (rxForm.prescription) {
      await dispatch(updatePrescription({ id: rxForm.prescription._id, ...body })).unwrap()
      toast.success('Prescription updated successfully')
    } else {
      await dispatch(createPrescription({ medicalRecord: rxForm.record._id, ...body })).unwrap()
      toast.success('Prescription added successfully')
    }
    setRxForm(null)
  }

  const handleDelete = async (record) => {
    if (!window.confirm('Bu muayene kaydı ve reçetesi silinsin mi?')) return
    try {
      await dispatch(deleteRecord(record._id)).unwrap()
      toast.success('Medical record deleted successfully')
    } catch {
      // Hata bildirimi yukarıdaki useEffect tarafından gösteriliyor
    }
  }

  const vitalsText = (v = {}) => {
    const parts = []
    if (v.systolic && v.diastolic) parts.push(`Tansiyon ${v.systolic}/${v.diastolic}`)
    if (v.temperature) parts.push(`Ateş ${v.temperature} °C`)
    if (v.pulse) parts.push(`Nabız ${v.pulse}/dk`)
    return parts.length ? parts.join(' · ') : '-'
  }

  return (
    <div style={{ padding: 20 }}>
      <Navbar />
      <h2>{isPatient ? 'Muayenelerim' : 'Muayene Kayıtları'}</h2>

      {isDoctor && !recordForm && !rxForm && (
        <div style={{ marginBottom: 16 }}>
          <button onClick={() => setRecordForm({})}>Yeni muayene kaydı</button>
        </div>
      )}

      {recordForm && (
        <RecordForm
          key={recordForm.record?._id || 'new'}
          record={recordForm.record}
          appointments={eligibleAppointments}
          onSubmit={handleSaveRecord}
          onCancel={() => setRecordForm(null)}
        />
      )}

      {rxForm && (
        <PrescriptionForm
          key={rxForm.prescription?._id || rxForm.record._id}
          prescription={rxForm.prescription}
          medications={medications}
          onSubmit={handleSavePrescription}
          onCancel={() => setRxForm(null)}
        />
      )}

      {records.map((r) => {
        const rx = prescriptionByRecord[r._id]
        return (
          <div key={r._id} style={{ border: '1px solid #ccc', padding: 12, marginBottom: 12 }}>
            <h4 style={{ margin: '0 0 8px' }}>
              {formatDate(r.appointment?.date || r.createdAt)}
              {!isPatient && ` - Hasta: ${r.patient?.fullName}`}
              {!isDoctor && ` - Doktor: ${r.doctor?.fullName} (${r.doctor?.specialty})`}
            </h4>
            <p style={{ margin: '4px 0' }}>
              <b>Şikayet:</b> {r.complaint}
            </p>
            <p style={{ margin: '4px 0' }}>
              <b>Teşhis:</b> {r.diagnosis || '-'}
              {r.icd10Code && ` (${r.icd10Code})`}
            </p>
            <p style={{ margin: '4px 0' }}>
              <b>Vital bulgular:</b> {vitalsText(r.vitals)}
            </p>
            {r.notes && (
              <p style={{ margin: '4px 0' }}>
                <b>Not:</b> {r.notes}
              </p>
            )}

            <div style={{ marginTop: 8 }}>
              <b>Reçete:</b>
              {rx ? (
                <>
                  <table border="1" cellPadding="4" style={{ borderCollapse: 'collapse', marginTop: 4 }}>
                    <thead>
                      <tr>
                        <th>İlaç</th>
                        <th>Form</th>
                        <th>Doz</th>
                        <th>Sıklık</th>
                        <th>Süre</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rx.items.map((item) => (
                        <tr key={item._id}>
                          <td>
                            {item.medication?.name}
                            {item.medication?.strength && ` (${item.medication.strength})`}
                          </td>
                          <td>{formLabels[item.medication?.form]}</td>
                          <td>{item.dose}</td>
                          <td>{item.frequency}</td>
                          <td>{item.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rx.notes && <p style={{ margin: '4px 0' }}>Not: {rx.notes}</p>}
                </>
              ) : (
                <span> Reçete yazılmamış</span>
              )}
            </div>

            <div style={{ marginTop: 8 }}>
              {isDoctor && (
                <>
                  <button onClick={() => setRecordForm({ record: r })}>Kaydı düzenle</button>{' '}
                  <button onClick={() => setRxForm({ record: r, prescription: rx })}>
                    {rx ? 'Reçeteyi düzenle' : 'Reçete yaz'}
                  </button>
                </>
              )}
              {isAdmin && <button onClick={() => handleDelete(r)}>Sil</button>}
            </div>
          </div>
        )
      })}

      {records.length === 0 && <p>Muayene kaydı bulunamadı</p>}
    </div>
  )
}