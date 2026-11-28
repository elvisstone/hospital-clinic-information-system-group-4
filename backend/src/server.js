import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import seed from './seed.js';
import authRoutes from './routes/auth.js';
import patientRoutes from './routes/patients.js';
import doctorRoutes from './routes/doctors.js';
import appointmentRoutes from './routes/appointments.js';
import departmentRoutes from './routes/departments.js';
import scheduleRoutes from './routes/schedules.js';
import medicationRoutes from './routes/medications.js';
import medicalRecordRoutes from './routes/medicalRecords.js';
import prescriptionRoutes from './routes/prescriptions.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/prescriptions', prescriptionRoutes);

// Hata yakalayıcı (route'lardan sonra gelmeli)
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const messages = {
      nationalId: 'Bu TC kimlik numarası zaten kayıtlı',
      username: 'This username is already taken',
      name: 'This name already exists',
      doctor: 'This time slot or schedule is already taken',
      appointment: 'A record already exists for this appointment',
      medicalRecord: 'A prescription already exists for this record',
    };
    return res.status(409).json({ message: messages[field] || 'Duplicate value' });
  }
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: details.join('. ') || err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }
  console.error(err);
  res.status(500).json({ message: 'Sunucu hatası' });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(seed)
  .then(() => app.listen(PORT, () => console.log(`Server -> ${PORT}`)))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });