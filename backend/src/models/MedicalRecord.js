import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true, // bir randevuya tek muayene kaydı
    },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    complaint: { type: String, required: true, trim: true },
    diagnosis: { type: String, trim: true },
    icd10Code: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z]\d{2}(\.\d{1,4})?$/, 'icd10Code must look like I10 or J45.0'],
    },
    notes: { type: String, trim: true },
    vitals: {
      systolic: {
        type: Number,
        min: [50, 'Systolic pressure must be between 50 and 260'],
        max: [260, 'Systolic pressure must be between 50 and 260'],
      },
      diastolic: {
        type: Number,
        min: [30, 'Diastolic pressure must be between 30 and 160'],
        max: [160, 'Diastolic pressure must be between 30 and 160'],
      },
      temperature: {
        type: Number,
        min: [30, 'Temperature must be between 30 and 45'],
        max: [45, 'Temperature must be between 30 and 45'],
      },
      pulse: {
        type: Number,
        min: [20, 'Pulse must be between 20 and 250'],
        max: [250, 'Pulse must be between 20 and 250'],
      },
    },
  },
  { timestamps: true }
);

medicalRecordSchema.pre('validate', function () {
  const v = this.vitals;
  if (v?.systolic && v?.diastolic && v.diastolic >= v.systolic) {
    this.invalidate('vitals.diastolic', 'Diastolic pressure must be lower than systolic pressure');
  }
});

export default mongoose.model('MedicalRecord', medicalRecordSchema);