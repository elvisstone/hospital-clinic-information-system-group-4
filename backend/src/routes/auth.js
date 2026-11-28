import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';

const router = Router();

const optional = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

router.post('/register', async (req, res) => {
  const { username, password, fullName, nationalId, birthDate, gender } = req.body;

  const required = [username, password, fullName, nationalId, birthDate, gender];
  if (required.some((v) => typeof v !== 'string' || !v.trim())) {
    return res.status(400).json({
      message: 'Full name, username, password, national ID, birth date and gender are required',
    });
  }
  if (username.trim().length < 3) {
    return res.status(400).json({ message: 'Username must be at least 3 characters' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  if (await User.findOne({ username: username.trim() })) {
    return res.status(409).json({ message: 'This username is already taken' });
  }
  // Var olan bir hasta kaydı başkası tarafından sahiplenilemesin
  if (await Patient.findOne({ nationalId: nationalId.trim() })) {
    return res.status(409).json({
      message: 'A patient with this national ID already exists. Please contact the hospital.',
    });
  }

  const patient = await Patient.create({
    fullName: fullName.trim(),
    nationalId: nationalId.trim(),
    birthDate,
    gender,
    phone: optional(req.body.phone),
    bloodType: optional(req.body.bloodType),
    allergies: optional(req.body.allergies),
  });

  try {
    // Rol istemciden alınmaz, kayıt olan herkes patient olur
    await User.create({
      username: username.trim(),
      password,
      fullName: fullName.trim(),
      role: 'patient',
      patient: patient._id,
    });
  } catch (err) {
    await Patient.findByIdAndDelete(patient._id);
    throw err;
  }

  res.status(201).json({ message: 'Registered successfully' });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Kullanıcı adı ve şifre gerekli' });
  }

  const user = await User.findOne({ username });

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Kullanıcı adı veya şifre hatalı' });
  }

  let doctorId;
  if (user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: user._id });
    if (doctor) doctorId = String(doctor._id);
  }

  const token = jwt.sign(
    {
      id: user._id,
      role: user.role,
      fullName: user.fullName,
      patient: user.patient ? String(user.patient) : undefined,
      doctor: doctorId,
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    user: {
      id: user._id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    },
  });
});

export default router;