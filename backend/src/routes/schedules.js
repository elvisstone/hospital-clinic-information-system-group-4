import { Router } from 'express';
import Schedule from '../models/Schedule.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

const FIELDS = ['dayOfWeek', 'startTime', 'endTime', 'slotMinutes'];

router.get('/', authorize('admin', 'doctor'), async (req, res) => {
  const filter = {};
  if (req.user.role === 'doctor') {
    if (!req.user.doctor) return res.json([]);
    filter.doctor = req.user.doctor;
  } else if (typeof req.query.doctor === 'string') {
    filter.doctor = req.query.doctor;
  }
  res.json(await Schedule.find(filter).sort({ doctor: 1, dayOfWeek: 1 }));
});

router.post('/', authorize('admin'), async (req, res) => {
  const { doctor, dayOfWeek, startTime, endTime, slotMinutes } = req.body;
  const schedule = await Schedule.create({ doctor, dayOfWeek, startTime, endTime, slotMinutes });
  res.status(201).json(schedule);
});

router.put('/:id', authorize('admin'), async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) return res.status(404).json({ message: 'Schedule not found' });
  for (const key of FIELDS) {
    if (req.body[key] !== undefined) schedule[key] = req.body[key];
  }
  await schedule.save();
  res.json(schedule);
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  const schedule = await Schedule.findByIdAndDelete(req.params.id);
  if (!schedule) return res.status(404).json({ message: 'Schedule not found' });
  res.json({ message: 'Schedule deleted' });
});

export default router;