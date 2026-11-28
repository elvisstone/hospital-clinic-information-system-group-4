import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    nationalId: { type: String, required: true, unique: true, trim: true },
    birthDate: { type: Date, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    phone: { type: String, trim: true },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'],
    },
    allergies: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Patient', patientSchema);