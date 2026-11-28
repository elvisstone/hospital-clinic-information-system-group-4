import { Router } from 'express';
import Doctor from '../models/Doctor.js';
import { getSlots } from '../utils/slots.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', async (req, res) => {
  const doctors = await Doctor.find()
    .populate('user', 'fullName')
    .populate('department', 'name')
    .sort({ createdAt: 1 });

  res.json(
    doctors.map((d) => ({
      _id: d._id,
      fullName: d.user?.fullName,
      specialty: d.specialty,
      department: d.department?.name,
    }))
  );
});

router.get('/:id/slots', async (req, res) => {
  const slots = await getSlots(req.params.id, req.query.date);
  if (slots === null) {
    return res.status(400).json({ message: 'A valid date (YYYY-MM-DD) is required' });
  }
  res.json({ date: req.query.date, slots });
});

export default router;