import { Router } from 'express';
import Department from '../models/Department.js';
import Doctor from '../models/Doctor.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

const pick = (body) => {
  const data = {};
  for (const key of ['name', 'description']) {
    if (typeof body[key] === 'string') data[key] = body[key];
  }
  return data;
};

router.get('/', async (req, res) => {
  res.json(await Department.find().sort({ name: 1 }));
});

router.post('/', authorize('admin'), async (req, res) => {
  const department = await Department.create(pick(req.body));
  res.status(201).json(department);
});

router.put('/:id', authorize('admin'), async (req, res) => {
  const department = await Department.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true,
    runValidators: true,
  });
  if (!department) return res.status(404).json({ message: 'Department not found' });
  res.json(department);
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  if (await Doctor.exists({ department: req.params.id })) {
    return res.status(409).json({ message: 'This department still has doctors' });
  }
  const department = await Department.findByIdAndDelete(req.params.id);
  if (!department) return res.status(404).json({ message: 'Department not found' });
  res.json({ message: 'Department deleted' });
});

export default router;