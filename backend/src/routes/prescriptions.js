import { Router } from 'express';
import Prescription from '../models/Prescription.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Medication from '../models/Medication.js';
import scope from '../utils/scope.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

const populateOpts = [
  { path: 'patient', select: 'fullName' },
  { path: 'doctor', select: 'specialty user', populate: { path: 'user', select: 'fullName' } },
  { path: 'items.medication', select: 'name form strength' },
];

const format = (p) => {
  const o = p.toObject();
  return {
    _id: o._id,
    medicalRecord: String(o.medicalRecord),
    patient: o.patient && { _id: o.patient._id, fullName: o.patient.fullName },
    doctor:
      o.doctor && {
        _id: o.doctor._id,
        fullName: o.doctor.user?.fullName,
        specialty: o.doctor.specialty,
      },
    items: o.items.map((i) => ({
      _id: i._id,
      medication:
        i.medication && {
          _id: i.medication._id,
          name: i.medication.name,
          form: i.medication.form,
          strength: i.medication.strength,
        },
      dose: i.dose,
      frequency: i.frequency,
      duration: i.duration,
    })),
    notes: o.notes,
    createdAt: o.createdAt,
  };
};

const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

// Gelen ilaç satırlarını doğrular ve temizler, geçersizse null döner
function cleanItems(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const cleaned = [];
  for (const item of items) {
    if (!item || typeof item.medication !== 'string' || !text(item.dose)) return null;
    cleaned.push({
      medication: item.medication,
      dose: text(item.dose),
      frequency: text(item.frequency),
      duration: text(item.duration),
    });
  }
  return cleaned;
}

async function medicationsExist(items) {
  const ids = [...new Set(items.map((i) => i.medication))];
  return (await Medication.countDocuments({ _id: { $in: ids } })) === ids.length;
}

// Listele (admin hepsi, doctor kendi yazdıkları, patient kendi reçeteleri)
router.get('/', authorize('admin', 'doctor', 'patient'), async (req, res) => {
  const filter = scope(req);
  if (!filter) return res.json([]);
  const items = await Prescription.find(filter).populate(populateOpts).sort({ createdAt: -1 });
  res.json(items.map(format));
});

// Reçete yaz (sadece doctor, kendi muayene kaydı için)
router.post('/', authorize('doctor'), async (req, res) => {
  const { medicalRecord } = req.body;
  const items = cleanItems(req.body.items);

  if (typeof medicalRecord !== 'string') {
    return res.status(400).json({ message: 'Medical record is required' });
  }
  if (!items) {
    return res
      .status(400)
      .json({ message: 'At least one medication with a dose is required' });
  }

  const record = await MedicalRecord.findById(medicalRecord);
  if (!record) return res.status(404).json({ message: 'Medical record not found' });

  if (String(record.doctor) !== String(req.user.doctor)) {
    return res.status(403).json({ message: 'You can only write prescriptions for your own records' });
  }
  if (await Prescription.exists({ medicalRecord: record._id })) {
    return res.status(409).json({ message: 'A prescription already exists for this record' });
  }
  if (!(await medicationsExist(items))) {
    return res.status(404).json({ message: 'Medication not found' });
  }

  const prescription = await Prescription.create({
    medicalRecord: record._id,
    patient: record.patient,
    doctor: record.doctor,
    items,
    notes: text(req.body.notes),
  });
  await prescription.populate(populateOpts);
  res.status(201).json(format(prescription));
});

// Güncelle (sadece doctor, kendi reçetesi)
router.put('/:id', authorize('doctor'), async (req, res) => {
  const prescription = await Prescription.findById(req.params.id);
  if (!prescription) return res.status(404).json({ message: 'Prescription not found' });

  if (String(prescription.doctor) !== String(req.user.doctor)) {
    return res.status(403).json({ message: 'You can only update your own prescriptions' });
  }

  if (req.body.items !== undefined) {
    const items = cleanItems(req.body.items);
    if (!items) {
      return res
        .status(400)
        .json({ message: 'At least one medication with a dose is required' });
    }
    if (!(await medicationsExist(items))) {
      return res.status(404).json({ message: 'Medication not found' });
    }
    prescription.items = items;
  }
  if (typeof req.body.notes === 'string') prescription.notes = req.body.notes.trim();

  await prescription.save();
  await prescription.populate(populateOpts);
  res.json(format(prescription));
});

// Sil (sadece admin)
router.delete('/:id', authorize('admin'), async (req, res) => {
  const prescription = await Prescription.findByIdAndDelete(req.params.id);
  if (!prescription) return res.status(404).json({ message: 'Prescription not found' });
  res.json({ message: 'Prescription deleted' });
});

export default router;