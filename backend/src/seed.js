import User from './models/User.js';
import Patient from './models/Patient.js';
import Doctor from './models/Doctor.js';
import Appointment from './models/Appointment.js';
import Department from './models/Department.js';
import Schedule from './models/Schedule.js';
import Medication from './models/Medication.js';
import MedicalRecord from './models/MedicalRecord.js';
import Prescription from './models/Prescription.js';

export default async function seed() {
  if ((await User.countDocuments()) === 0) {
    await User.create([
      { username: 'admin', password: 'admin123', fullName: 'Administrator', role: 'admin' },
      { username: 'doctor', password: 'doctor123', fullName: 'Dr. Ayşe Yılmaz', role: 'doctor' },
      { username: 'reception', password: 'reception123', fullName: 'Mehmet Demir', role: 'receptionist' },
    ]);
    console.log('Users seeded');
  }

  if ((await Patient.countDocuments()) === 0) {
    await Patient.create([
      { fullName: 'Ali Kaya', nationalId: '10000000001', birthDate: '1985-03-12', gender: 'male', phone: '05550000001', bloodType: 'A+', allergies: 'Penicillin' },
      { fullName: 'Zeynep Çelik', nationalId: '10000000002', birthDate: '1992-07-25', gender: 'female', phone: '05550000002', bloodType: '0+', allergies: 'None' },
      { fullName: 'Mustafa Arslan', nationalId: '10000000003', birthDate: '1970-11-02', gender: 'male', phone: '05550000003', bloodType: 'B-', allergies: 'Pollen' },
    ]);
    console.log('Sample patients seeded');
  }

  if (!(await User.findOne({ username: 'patient' }))) {
    const ali = await Patient.findOne({ nationalId: '10000000001' });
    if (ali) {
      await User.create({
        username: 'patient',
        password: 'patient123',
        fullName: ali.fullName,
        role: 'patient',
        patient: ali._id,
      });
      console.log('Patient test account seeded');
    }
  }

  const departments = {};
  for (const name of ['Cardiology', 'Orthopedics', 'Dermatology']) {
    departments[name] = (await Department.findOne({ name })) || (await Department.create({ name }));
  }

  const doctorDefs = [
    { username: 'doctor', fullName: 'Dr. Ayşe Yılmaz', specialty: 'Cardiology', department: 'Cardiology' },
    { username: 'doctor2', fullName: 'Dr. Mehmet Kara', specialty: 'Orthopedics', department: 'Orthopedics' },
    { username: 'doctor3', fullName: 'Dr. Elif Şahin', specialty: 'Dermatology', department: 'Dermatology' },
  ];

  for (const d of doctorDefs) {
    let user = await User.findOne({ username: d.username });
    if (!user) {
      user = await User.create({
        username: d.username,
        password: 'doctor123',
        fullName: d.fullName,
        role: 'doctor',
      });
    }
    await Doctor.updateOne(
      { user: user._id },
      { $set: { specialty: d.specialty, department: departments[d.department]._id } },
      { upsert: true }
    );
  }

  for (const doctor of await Doctor.find()) {
    if ((await Schedule.countDocuments({ doctor: doctor._id })) === 0) {
      await Schedule.insertMany(
        [1, 2, 3, 4, 5].map((dayOfWeek) => ({
          doctor: doctor._id,
          dayOfWeek,
          startTime: '09:00',
          endTime: '17:00',
          slotMinutes: 30,
        }))
      );
    }
  }

  if ((await Appointment.countDocuments()) === 0) {
    const doctors = await Doctor.find().sort({ createdAt: 1 });
    const ali = await Patient.findOne({ nationalId: '10000000001' });
    const others = await Patient.find(ali ? { _id: { $ne: ali._id } } : {})
      .sort({ createdAt: 1 })
      .limit(11);
    const patients = ali ? [ali, ...others] : others;

    const day = 24 * 60 * 60 * 1000;
    const hour = 60 * 60 * 1000;
    const base = new Date();
    base.setHours(9, 0, 0, 0);
    const reasons = ['Follow-up', 'Headache', 'Chest pain', 'Skin rash', 'Knee pain', 'Routine checkup'];

    const list = patients.map((p, i) => {
      const offset = i - 4;
      return {
        patient: p._id,
        doctor: doctors[i % doctors.length]._id,
        date: new Date(base.getTime() + offset * day + (i % 5) * hour),
        reason: reasons[i % reasons.length],
        status: offset < 0 ? 'completed' : 'scheduled',
      };
    });

    if (ali && doctors[1]) {
      list.push({
        patient: ali._id,
        doctor: doctors[1]._id,
        date: new Date(base.getTime() + 7 * day),
        reason: 'Knee pain',
        status: 'scheduled',
      });
    }

    await Appointment.insertMany(list);
    console.log('Sample doctors and appointments seeded');
  }

  if ((await Medication.countDocuments()) === 0) {
    await Medication.insertMany([
      { name: 'Acetaminophen 500 mg', activeIngredient: 'Acetaminophen', form: 'tablet', strength: '500 mg' },
      { name: 'Flurbiprofen 100 mg', activeIngredient: 'Flurbiprofen', form: 'tablet', strength: '100 mg' },
      { name: 'Amoxicillin-Clavulanate 1000 mg', activeIngredient: 'Amoxicillin + Clavulanic acid', form: 'tablet', strength: '1000 mg' },
      { name: 'Salbutamol', activeIngredient: 'Salbutamol', form: 'inhaler', strength: '100 mcg' },
      { name: 'Metoprolol 50 mg', activeIngredient: 'Metoprolol', form: 'tablet', strength: '50 mg' },
      { name: 'Diclofenac Gel', activeIngredient: 'Diclofenac', form: 'cream', strength: '1%' },
      { name: 'Dexpanthenol Cream', activeIngredient: 'Dexpanthenol', form: 'cream', strength: '5%' },
      { name: 'Ciprofloxacin 500 mg', activeIngredient: 'Ciprofloxacin', form: 'tablet', strength: '500 mg' },
    ]);
  }

  if ((await MedicalRecord.countDocuments()) === 0) {
    const done = await Appointment.find({ status: 'completed' }).sort({ date: 1 }).limit(4);
    const meds = await Medication.find().sort({ name: 1 });

    const samples = [
      { complaint: 'Chest pain and palpitations', diagnosis: 'Hypertension', icd10Code: 'I10', notes: 'Salt restriction advised, follow-up in 2 weeks.', vitals: { systolic: 145, diastolic: 92, pulse: 88, temperature: 36.6 } },
      { complaint: 'Knee pain', diagnosis: 'Knee osteoarthritis', icd10Code: 'M17.9', notes: 'Exercise and cold compress advised.', vitals: { systolic: 125, diastolic: 80, pulse: 74, temperature: 36.5 } },
      { complaint: 'Skin rash and itching', diagnosis: 'Contact dermatitis', icd10Code: 'L25.9', notes: 'Avoid the triggering substance.', vitals: { systolic: 118, diastolic: 76, pulse: 70, temperature: 36.7 } },
      { complaint: 'Routine checkup', diagnosis: 'Healthy', icd10Code: 'Z00.0', notes: 'Follow-up in one year.', vitals: { systolic: 120, diastolic: 78, pulse: 72, temperature: 36.6 } },
    ];

    for (const [i, appt] of done.entries()) {
      const record = await MedicalRecord.create({
        ...samples[i % samples.length],
        appointment: appt._id,
        patient: appt.patient,
        doctor: appt.doctor,
      });
      await Prescription.create({
        medicalRecord: record._id,
        patient: appt.patient,
        doctor: appt.doctor,
        items: [
          { medication: meds[i % meds.length]._id, dose: '1 tablet', frequency: 'Twice daily', duration: '7 days' },
        ],
        notes: 'Take with food.',
      });
    }
    console.log('Sample medical records and prescriptions seeded');
  }
}