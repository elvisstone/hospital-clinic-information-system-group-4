import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import { getSlots } from '../utils/slots.js';
import { protect, authorize } from '../middleware/auth.js';
import MedicalRecord from '../models/MedicalRecord.js';

const router = Router();

router.use(protect);

const populateOpts = [
  { path: 'patient', select: 'fullName nationalId' },
  {
    path: 'doctor',
    select: 'specialty user',
    populate: { path: 'user', select: 'fullName' },
  },
];

const format = (a) => ({
  _id: a._id,
  date: a.date,
  duration: a.duration,
  reason: a.reason,
  status: a.status,
  patient:
    a.patient && {
      _id: a.patient._id,
      fullName: a.patient.fullName,
      nationalId: a.patient.nationalId,
    },
  doctor:
    a.doctor && {
      _id: a.doctor._id,
      fullName: a.doctor.user?.fullName,
      specialty: a.doctor.specialty,
    },
});

const parseDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

function scope(req) {
  const { role, doctor, patient } = req.user;
  if (role === 'doctor') return doctor ? { doctor } : null;
  if (role === 'patient') return patient ? { patient } : null;
  return {}; // admin, receptionist
}

router.get('/', async (req, res) => {
  const filter = scope(req);
  if (!filter) return res.json([]);
  const items = await Appointment.find(filter).populate(populateOpts).sort({ date: -1 });
  res.json(items.map(format));
});

router.post('/', authorize('admin', 'receptionist', 'patient'), async (req, res) => {
  const patient = req.user.role === 'patient' ? req.user.patient : req.body.patient;
  const { doctor, reason } = req.body;
  const date = parseDate(req.body.date);

  if (typeof patient !== 'string' || typeof doctor !== 'string' || !date) {
    return res.status(400).json({ message: 'Patient, doctor and a valid date are required' });
  }
  if (!(await Patient.exists({ _id: patient }))) {
    return res.status(404).json({ message: 'Patient not found' });
  }
  if (!(await Doctor.exists({ _id: doctor }))) {
    return res.status(404).json({ message: 'Doctor not found' });
  }

  const dateStr = new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const slots = await getSlots(doctor, dateStr);
  if (!slots || !slots.some((s) => new Date(s).getTime() === date.getTime())) {
    return res.status(409).json({ message: 'This time slot is not available' });
  }

  const created = await Appointment.create({
    patient,
    doctor,
    date,
    reason: typeof reason === 'string' ? reason.trim() : undefined,
  });
  await created.populate(populateOpts);
  res.status(201).json(format(created));
});

router.put('/:id', authorize('admin', 'receptionist', 'doctor', 'patient'), async (req, res) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });

  const { role } = req.user;

  if (role === 'doctor' && String(appt.doctor) !== String(req.user.doctor)) {
    return res.status(403).json({ message: 'You can only update your own appointments' });
  }
  if (role === 'patient') {
    if (String(appt.patient) !== String(req.user.patient)) {
      return res.status(403).json({ message: 'You can only update your own appointments' });
    }
    if (appt.status !== 'scheduled') {
      return res.status(400).json({ message: 'Only scheduled appointments can be changed' });
    }
  }

  const { status, reason } = req.body;

  if (status !== undefined) {
    const allStatuses = ['scheduled', 'in-progress', 'completed', 'cancelled', 'no-show'];
    const allowed =
      role === 'doctor'
        ? ['in-progress', 'completed', 'cancelled', 'no-show']
        : role === 'patient'
        ? ['cancelled']
        : allStatuses;
    if (!allowed.includes(status)) {
      return res.status(403).json({ message: 'You cannot set this status' });
    }
    appt.status = status;
  }

  if ((role === 'admin' || role === 'receptionist') && typeof reason === 'string') {
    appt.reason = reason.trim();
  }

  await appt.save();
  await appt.populate(populateOpts);
  res.json(format(appt));
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  if (await MedicalRecord.exists({ appointment: req.params.id })) {
    return res.status(409).json({ message: 'This appointment has a medical record' });
  }
  const appt = await Appointment.findByIdAndDelete(req.params.id);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  res.json({ message: 'Appointment deleted' });
});

export default router;