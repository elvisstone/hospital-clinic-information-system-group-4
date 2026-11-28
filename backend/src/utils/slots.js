import Schedule from '../models/Schedule.js';
import Appointment from '../models/Appointment.js';

const TZ = '+03:00'; // Europe/Istanbul

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// dateStr: "YYYY-MM-DD". Boş saatleri ISO metin dizisi olarak döndürür, tarih geçersizse null.
export async function getSlots(doctorId, dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;

  const noon = new Date(`${dateStr}T12:00:00${TZ}`);
  if (Number.isNaN(noon.getTime())) return null;

  const schedule = await Schedule.findOne({ doctor: doctorId, dayOfWeek: noon.getUTCDay() });
  if (!schedule) return [];

  const dayStart = new Date(`${dateStr}T00:00:00${TZ}`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const booked = await Appointment.find({
    doctor: doctorId,
    status: { $ne: 'cancelled' },
    date: { $gte: dayStart, $lt: dayEnd },
  }).select('date');
  const bookedTimes = new Set(booked.map((a) => a.date.getTime()));

  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  const now = new Date();
  const slots = [];

  for (let m = start; m + schedule.slotMinutes <= end; m += schedule.slotMinutes) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    const slot = new Date(`${dateStr}T${hh}:${mm}:00${TZ}`);
    if (slot > now && !bookedTimes.has(slot.getTime())) slots.push(slot.toISOString());
  }

  return slots;
}