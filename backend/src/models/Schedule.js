import mongoose from 'mongoose';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    dayOfWeek: { type: Number, min: 0, max: 6, required: true }, // 0 = Pazar, 1 = Pazartesi ...
    startTime: { type: String, required: true, match: timeRegex },
    endTime: { type: String, required: true, match: timeRegex },
    slotMinutes: { type: Number, default: 30, min: 5, max: 120 },
  },
  { timestamps: true }
);

// Bir doktorun bir güne tek çalışma kaydı olur
scheduleSchema.index({ doctor: 1, dayOfWeek: 1 }, { unique: true });

scheduleSchema.pre('validate', function () {
  if (this.startTime && this.endTime && this.startTime >= this.endTime) {
    this.invalidate('endTime', 'endTime must be after startTime');
  }
});

export default mongoose.model('Schedule', scheduleSchema);