import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { FiPlus, FiEdit2, FiTrash2, FiFileText } from 'react-icons/fi'
import Navbar from '../../components/Navbar'
import Modal from '../../components/Modal'
import Badge from '../../components/Badge'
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
  new Date(value).toLocaleString('en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  })

const formLabels = {
  tablet: 'Tablet',
  capsule: 'Capsule',
  syrup: 'Syrup',
  injection: 'Injection',
  cream: 'Cream/Gel',
  drops: 'Drops',
  inhaler: 'Inhaler',
  other: 'Other',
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

  // Appointments a record can be written for: no record yet, not cancelled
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
    if (!window.confirm('Delete this medical record and its prescription?')) return
    try {
      await dispatch(deleteRecord(record._id)).unwrap()
      toast.success('Medical record deleted successfully')
    } catch {
      // The error toast is shown by the useEffect above
    }
  }

  const vitalsText = (v = {}) => {
    const parts = []
    if (v.systolic && v.diastolic) parts.push(`BP ${v.systolic}/${v.diastolic}`)
    if (v.temperature) parts.push(`Temp ${v.temperature} °C`)
    if (v.pulse) parts.push(`Pulse ${v.pulse}/min`)
    return parts.length ? parts.join(' · ') : '-'
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="page-header">
          <div>
            <h2>{isPatient ? 'My Visits' : 'Medical Records'}</h2>
            <p>{records.length} records</p>
          </div>
          {isDoctor && (
            <button className="btn btn-primary" onClick={() => setRecordForm({})}>
              <FiPlus /> New medical record
            </button>
          )}
        </div>

        {recordForm && (
          <Modal onClose={() => setRecordForm(null)}>
            <RecordForm
              key={recordForm.record?._id || 'new'}
              record={recordForm.record}
              appointments={eligibleAppointments}
              onSubmit={handleSaveRecord}
              onCancel={() => setRecordForm(null)}
            />
          </Modal>
        )}

        {rxForm && (
          <Modal onClose={() => setRxForm(null)}>
            <PrescriptionForm
              key={rxForm.prescription?._id || rxForm.record._id}
              prescription={rxForm.prescription}
              medications={medications}
              onSubmit={handleSavePrescription}
              onCancel={() => setRxForm(null)}
            />
          </Modal>
        )}

        <div className="record-list">
          {records.map((r) => {
            const rx = prescriptionByRecord[r._id]
            return (
              <div key={r._id} className="card record-card">
                <div className="record-head">
                  <div>
                    <div className="record-title">{formatDate(r.appointment?.date || r.createdAt)}</div>
                    <div className="record-sub">
                      {!isPatient && <>Patient: {r.patient?.fullName}</>}
                      {!isPatient && !isDoctor && ' · '}
                      {!isDoctor && (
                        <>
                          Doctor: {r.doctor?.fullName} ({r.doctor?.specialty})
                        </>
                      )}
                    </div>
                  </div>
                  {r.icd10Code && <Badge tone="info">{r.icd10Code}</Badge>}
                </div>

                <div className="record-grid">
                  <div className="record-item">
                    <span className="label">Complaint</span>
                    <span className="value">{r.complaint}</span>
                  </div>
                  <div className="record-item">
                    <span className="label">Diagnosis</span>
                    <span className="value">{r.diagnosis || '-'}</span>
                  </div>
                  <div className="record-item">
                    <span className="label">Vital signs</span>
                    <span className="value">{vitalsText(r.vitals)}</span>
                  </div>
                  {r.notes && (
                    <div className="record-item">
                      <span className="label">Note</span>
                      <span className="value">{r.notes}</span>
                    </div>
                  )}
                </div>

                <div className="record-section">
                  <p className="section-title">Prescription</p>
                  {rx ? (
                    <>
                      <div className="table-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
                        <table className="table inner-table">
                          <thead>
                            <tr>
                              <th>Medication</th>
                              <th>Form</th>
                              <th>Dose</th>
                              <th>Frequency</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rx.items.map((item) => (
                              <tr key={item._id}>
                                <td>
                                  <strong>{item.medication?.name}</strong>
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
                      </div>
                      {rx.notes && <p className="rx-note">Note: {rx.notes}</p>}
                    </>
                  ) : (
                    <span className="rx-note">No prescription written</span>
                  )}
                </div>

                {(isDoctor || isAdmin) && (
                  <div className="record-actions">
                    {isDoctor && (
                      <>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setRecordForm({ record: r })}
                        >
                          <FiEdit2 /> Edit record
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => setRxForm({ record: r, prescription: rx })}
                        >
                          {rx ? <FiEdit2 /> : <FiFileText />}
                          {rx ? 'Edit prescription' : 'Write prescription'}
                        </button>
                      </>
                    )}
                    {isAdmin && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>
                        <FiTrash2 /> Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {records.length === 0 && <div className="card empty">No medical records found</div>}
        </div>
      </main>
    </>
  )
}
