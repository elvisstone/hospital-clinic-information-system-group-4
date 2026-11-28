import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    duration: { type: Number, default: 30 }, // dakika
    reason: { type: String, trim: true },
    status: {
      type: String,
      enum: ['scheduled', 'in-progress', 'completed', 'cancelled', 'no-show'],
      default: 'scheduled',
    },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { doctor: 1, date: 1 },
  { unique: true, partialFilterExpression: { status: 'scheduled' } }
);

export default mongoose.model('Appointment', appointmentSchema);