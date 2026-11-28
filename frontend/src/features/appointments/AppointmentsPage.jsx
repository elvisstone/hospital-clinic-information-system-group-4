import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { FiPlus, FiCheck, FiUserX, FiX, FiTrash2 } from 'react-icons/fi'
import Navbar from '../../components/Navbar'
import Modal from '../../components/Modal'
import Badge from '../../components/Badge'
import AppointmentForm from './AppointmentForm'
import {
  fetchAppointments,
  fetchDoctors,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  clearAppointmentsError,
} from './appointmentsSlice'

const statusInfo = {
  scheduled: { label: 'Planlandı', tone: 'info' },
  'in-progress': { label: 'Devam ediyor', tone: 'warning' },
  completed: { label: 'Tamamlandı', tone: 'success' },
  cancelled: { label: 'İptal edildi', tone: 'muted' },
  'no-show': { label: 'Gelmedi', tone: 'danger' },
}

const formatDate = (value) =>
  new Date(value).toLocaleString('tr-TR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  })

export default function AppointmentsPage() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const { items, doctors, loading, error } = useSelector((state) => state.appointments)
  const [showForm, setShowForm] = useState(false)

  const role = user?.role
  const isAdmin = role === 'admin'
  const isDoctor = role === 'doctor'
  const isPatient = role === 'patient'
  const canBook = !isDoctor
  const canPickPatient = isAdmin || role === 'receptionist'
  const showPatientCol = !isPatient
  const showDoctorCol = !isDoctor
  const title = canPickPatient ? 'Appointments' : 'My Appointments'

  useEffect(() => {
    dispatch(fetchAppointments())
    if (canBook) dispatch(fetchDoctors())
  }, [dispatch, canBook])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearAppointmentsError())
    }
  }, [error, dispatch])

  const handleCreate = async (body) => {
    await dispatch(createAppointment(body)).unwrap()
    toast.success('Appointment booked successfully')
    setShowForm(false)
  }

  const changeStatus = async (appointment, status) => {
    try {
      await dispatch(updateAppointment({ id: appointment._id, status })).unwrap()
      toast.success('Appointment updated successfully')
    } catch {
      
    }
  }

  const handleDelete = async (appointment) => {
    if (!window.confirm('Delete this appointment?')) return
    try {
      await dispatch(deleteAppointment(appointment._id)).unwrap()
      toast.success('Appointment deleted successfully')
    } catch {
      
    }
  }

  const colCount = 4 + (showPatientCol ? 1 : 0) + (showDoctorCol ? 2 : 0)

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="page-header">
          <div>
            <h2>{title}</h2>
            <p>{items.length} randevu</p>
          </div>
          {canBook && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              <FiPlus /> New appointment
            </button>
          )}
        </div>

        {showForm && (
          <Modal onClose={() => setShowForm(false)}>
            <AppointmentForm
              doctors={doctors}
              canPickPatient={canPickPatient}
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </Modal>
        )}

        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                {showPatientCol && <th>Patient</th>}
                {showDoctorCol && <th>Doctor</th>}
                {showDoctorCol && <th>Specialty</th>}
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => {
                const open = a.status === 'scheduled' || a.status === 'in-progress'
                const info = statusInfo[a.status]
                return (
                  <tr key={a._id}>
                    <td>
                      <strong>{formatDate(a.date)}</strong>
                    </td>
                    {showPatientCol && <td>{a.patient?.fullName}</td>}
                    {showDoctorCol && <td>{a.doctor?.fullName}</td>}
                    {showDoctorCol && <td>{a.doctor?.specialty}</td>}
                    <td>{a.reason}</td>
                    <td>
                      <Badge tone={info?.tone}>{info?.label}</Badge>
                    </td>
                    <td>
                      <div className="actions">
                        {!isPatient && open && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => changeStatus(a, 'completed')}
                          >
                            <FiCheck /> Complete
                          </button>
                        )}
                        {!isPatient && a.status === 'scheduled' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => changeStatus(a, 'no-show')}
                          >
                            <FiUserX /> No-show
                          </button>
                        )}
                        {a.status === 'scheduled' && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => changeStatus(a, 'cancelled')}
                          >
                            <FiX /> Cancel
                          </button>
                        )}
                        {isAdmin && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a)}>
                            <FiTrash2 /> Delete
                          </button>
                        )}
                        {!open && !isAdmin && <span>-</span>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={colCount} className="empty">
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={colCount} className="empty">
                    No appointments found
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