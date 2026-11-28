import { Router } from 'express';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/auth.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';

const router = Router();

router.use(protect);

const isOwnRecord = (req, id) =>
  req.user.role === 'patient' && req.user.patient && String(req.user.patient) === String(id);

async function doctorHasPatient(req, patientId) {
  if (req.user.role !== 'doctor' || !req.user.doctor) return false;
  return Boolean(await Appointment.exists({ doctor: req.user.doctor, patient: patientId }));
}

router.get('/', async (req, res) => {
  const { role } = req.user;

  if (role === 'patient') {
    if (!req.user.patient) return res.json([]);
    const own = await Patient.findById(req.user.patient);
    return res.json(own ? [own] : []);
  }

  const { search } = req.query;
  const filter = {};

  if (typeof search === 'string' && search) {
    filter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { nationalId: { $regex: search, $options: 'i' } },
    ];
  }

  if (role === 'doctor') {
    if (!req.user.doctor) return res.json([]);
    const ids = await Appointment.distinct('patient', { doctor: req.user.doctor });
    filter._id = { $in: ids };
  }

  const patients = await Patient.find(filter).sort({ createdAt: -1 });
  res.json(patients);
});

router.get('/:id', async (req, res) => {
  if (req.user.role === 'patient' && !isOwnRecord(req, req.params.id)) {
    return res.status(403).json({ message: 'You can only view your own record' });
  }
  if (req.user.role === 'doctor' && !(await doctorHasPatient(req, req.params.id))) {
    return res.status(403).json({ message: 'You can only view patients with your appointments' });
  }
  const patient = await Patient.findById(req.params.id);
  if (!patient) return res.status(404).json({ message: 'Patient not found' });
  res.json(patient);
});

router.post('/', authorize('admin', 'receptionist'), async (req, res) => {
  const patient = await Patient.create(req.body);
  res.status(201).json(patient);
});

router.put('/:id', authorize('admin', 'doctor', 'patient'), async (req, res) => {
  let update = req.body;

  if (req.user.role === 'patient') {
    if (!isOwnRecord(req, req.params.id)) {
      return res.status(403).json({ message: 'You can only update your own record' });
    }
    update = {};
    for (const key of ['phone', 'allergies']) {
      if (typeof req.body[key] === 'string') update[key] = req.body[key];
    }
  }

  if (req.user.role === 'doctor' && !(await doctorHasPatient(req, req.params.id))) {
    return res.status(403).json({ message: 'You can only update patients with your appointments' });
  }

  const patient = await Patient.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });
  if (!patient) return res.status(404).json({ message: 'Patient not found' });
  res.json(patient);
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) return res.status(404).json({ message: 'Patient not found' });

  await Appointment.deleteMany({ patient: patient._id });
  await User.deleteMany({ patient: patient._id });
  await MedicalRecord.deleteMany({ patient: patient._id });
  await Prescription.deleteMany({ patient: patient._id });

  res.json({ message: 'Patient deleted' });
});

export default router;