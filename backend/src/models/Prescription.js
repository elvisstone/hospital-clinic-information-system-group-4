import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  medication: { type: mongoose.Schema.Types.ObjectId, ref: 'Medication', required: true },
  dose: { type: String, required: true, trim: true },
  frequency: { type: String, trim: true },
  duration: { type: String, trim: true },
});

const prescriptionSchema = new mongoose.Schema(
  {
    medicalRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
      required: true,
      unique: true, // bir muayeneye tek reçete
    },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    items: {
      type: [itemSchema],
      validate: [(v) => v.length > 0, 'At least one medication is required'],
    },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Prescription', prescriptionSchema);