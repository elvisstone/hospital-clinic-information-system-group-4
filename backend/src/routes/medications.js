import { Router } from 'express';
import Medication from '../models/Medication.js';
import Prescription from '../models/Prescription.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

const pick = (body) => {
  const data = {};
  for (const key of ['name', 'activeIngredient', 'form', 'strength']) {
    if (typeof body[key] === 'string') data[key] = body[key];
  }
  return data;
};

// Admin yönetir, doktor reçete yazarken seçer
router.get('/', authorize('admin', 'doctor'), async (req, res) => {
  res.json(await Medication.find().sort({ name: 1 }));
});

router.post('/', authorize('admin'), async (req, res) => {
  const medication = await Medication.create(pick(req.body));
  res.status(201).json(medication);
});

router.put('/:id', authorize('admin'), async (req, res) => {
  const medication = await Medication.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true,
    runValidators: true,
  });
  if (!medication) return res.status(404).json({ message: 'Medication not found' });
  res.json(medication);
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  if (await Prescription.exists({ 'items.medication': req.params.id })) {
    return res.status(409).json({ message: 'This medication is used in prescriptions' });
  }
  const medication = await Medication.findByIdAndDelete(req.params.id);
  if (!medication) return res.status(404).json({ message: 'Medication not found' });
  res.json({ message: 'Medication deleted' });
});

export default router;