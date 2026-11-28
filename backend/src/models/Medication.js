import mongoose from 'mongoose';

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    activeIngredient: { type: String, trim: true },
    form: {
      type: String,
      enum: ['tablet', 'capsule', 'syrup', 'injection', 'cream', 'drops', 'inhaler', 'other'],
      default: 'tablet',
    },
    strength: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Medication', medicationSchema);