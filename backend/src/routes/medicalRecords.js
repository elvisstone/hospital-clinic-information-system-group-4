import { Router } from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';
import scope from '../utils/scope.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

const populateOpts = [
  { path: 'appointment', select: 'date' },
  { path: 'patient', select: 'fullName nationalId' },
  { path: 'doctor', select: 'specialty user', populate: { path: 'user', select: 'fullName' } },
];

const format = (r) => {
  const o = r.toObject();
  return {
    _id: o._id,
    appointment: o.appointment && { _id: o.appointment._id, date: o.appointment.date },
    patient:
      o.patient && {
        _id: o.patient._id,
        fullName: o.patient.fullName,
        nationalId: o.patient.nationalId,
      },
    doctor:
      o.doctor && {
        _id: o.doctor._id,
        fullName: o.doctor.user?.fullName,
        specialty: o.doctor.specialty,
      },
    complaint: o.complaint,
    diagnosis: o.diagnosis,
    icd10Code: o.icd10Code,
    notes: o.notes,
    vitals: o.vitals || {},
    createdAt: o.createdAt,
  };
};

const TEXT_FIELDS = ['complaint', 'diagnosis', 'icd10Code', 'notes'];
const VITAL_FIELDS = ['systolic', 'diastolic', 'temperature', 'pulse'];

function pickFields(body) {
  const data = {};
  for (const key of TEXT_FIELDS) {
    if (typeof body[key] === 'string') data[key] = body[key];
  }
  if (body.vitals && typeof body.vitals === 'object') {
    data.vitals = {};
    for (const key of VITAL_FIELDS) {
      if (typeof body.vitals[key] === 'number') data.vitals[key] = body.vitals[key];
    }
  }
  return data;
}

// Listele (admin hepsi, doctor kendi yazdıkları, patient kendi kayıtları)
router.get('/', authorize('admin', 'doctor', 'patient'), async (req, res) => {
  const filter = scope(req);
  if (!filter) return res.json([]);
  const records = await MedicalRecord.find(filter).populate(populateOpts).sort({ createdAt: -1 });
  res.json(records.map(format));
});

// Muayene kaydı yaz (sadece doctor, kendi randevusu için)
router.post('/', authorize('doctor'), async (req, res) => {
  const { appointment, complaint } = req.body;

  if (typeof appointment !== 'string' || typeof complaint !== 'string' || !complaint.trim()) {
    return res.status(400).json({ message: 'Appointment and complaint are required' });
  }

  const appt = await Appointment.findById(appointment);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });

  if (String(appt.doctor) !== String(req.user.doctor)) {
    return res.status(403).json({ message: 'You can only write records for your own appointments' });
  }
  if (!['scheduled', 'in-progress', 'completed'].includes(appt.status)) {
    return res
      .status(400)
      .json({ message: 'Records cannot be created for cancelled or missed appointments' });
  }
  if (await MedicalRecord.exists({ appointment: appt._id })) {
    return res.status(409).json({ message: 'A record already exists for this appointment' });
  }

  const record = await MedicalRecord.create({
    ...pickFields(req.body),
    appointment: appt._id,
    patient: appt.patient,
    doctor: appt.doctor,
  });

  // Muayene kaydı yazılınca randevu tamamlanmış sayılır
  if (appt.status !== 'completed') {
    appt.status = 'completed';
    await appt.save();
  }

  await record.populate(populateOpts);
  res.status(201).json(format(record));
});

// Güncelle (sadece doctor, kendi kaydı)
router.put('/:id', authorize('doctor'), async (req, res) => {
  const record = await MedicalRecord.findById(req.params.id);
  if (!record) return res.status(404).json({ message: 'Medical record not found' });

  if (String(record.doctor) !== String(req.user.doctor)) {
    return res.status(403).json({ message: 'You can only update your own records' });
  }

  record.set(pickFields(req.body));
  await record.save();
  await record.populate(populateOpts);
  res.json(format(record));
});

// Sil (sadece admin, reçetesi de silinir)
router.delete('/:id', authorize('admin'), async (req, res) => {
  const record = await MedicalRecord.findByIdAndDelete(req.params.id);
  if (!record) return res.status(404).json({ message: 'Medical record not found' });
  await Prescription.deleteMany({ medicalRecord: record._id });
  res.json({ message: 'Medical record deleted' });
});

export default router;