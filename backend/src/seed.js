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
      { username: 'admin', password: 'admin123', fullName: 'Sistem Yöneticisi', role: 'admin' },
      { username: 'doctor', password: 'doctor123', fullName: 'Dr. Ayşe Yılmaz', role: 'doctor' },
      { username: 'reception', password: 'reception123', fullName: 'Mehmet Demir', role: 'receptionist' },
    ]);
    console.log('Kullanıcılar eklendi');
  }

  if ((await Patient.countDocuments()) === 0) {
    await Patient.create([
      { fullName: 'Ali Kaya', nationalId: '10000000001', birthDate: '1985-03-12', gender: 'male', phone: '05550000001', bloodType: 'A+', allergies: 'Penisilin' },
      { fullName: 'Zeynep Çelik', nationalId: '10000000002', birthDate: '1992-07-25', gender: 'female', phone: '05550000002', bloodType: '0+', allergies: 'Yok' },
      { fullName: 'Mustafa Arslan', nationalId: '10000000003', birthDate: '1970-11-02', gender: 'male', phone: '05550000003', bloodType: 'B-', allergies: 'Polen' },
    ]);
    console.log('Örnek hastalar eklendi');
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
      console.log('Hasta test hesabı eklendi');
    }
  }

  const departments = {};
  for (const name of ['Kardiyoloji', 'Ortopedi', 'Dermatoloji']) {
    departments[name] = (await Department.findOne({ name })) || (await Department.create({ name }));
  }

  const doctorDefs = [
    { username: 'doctor', fullName: 'Dr. Ayşe Yılmaz', specialty: 'Kardiyoloji', department: 'Kardiyoloji' },
    { username: 'doctor2', fullName: 'Dr. Mehmet Kara', specialty: 'Ortopedi', department: 'Ortopedi' },
    { username: 'doctor3', fullName: 'Dr. Elif Şahin', specialty: 'Dermatoloji', department: 'Dermatoloji' },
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
    const reasons = ['Kontrol', 'Baş ağrısı', 'Göğüs ağrısı', 'Cilt döküntüsü', 'Diz ağrısı', 'Rutin muayene'];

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
        reason: 'Diz ağrısı',
        status: 'scheduled',
      });
    } 

    if ((await Medication.countDocuments()) === 0) {
      await Medication.insertMany([
        { name: 'Parasetamol 500 mg', activeIngredient: 'Parasetamol', form: 'tablet', strength: '500 mg' },
        { name: 'Flurbiprofen 100 mg', activeIngredient: 'Flurbiprofen', form: 'tablet', strength: '100 mg' },
        { name: 'Amoksisilin-Klavulanat 1000 mg', activeIngredient: 'Amoksisilin + Klavulanik asit', form: 'tablet', strength: '1000 mg' },
        { name: 'Salbutamol', activeIngredient: 'Salbutamol', form: 'inhaler', strength: '100 mcg' },
        { name: 'Metoprolol 50 mg', activeIngredient: 'Metoprolol', form: 'tablet', strength: '50 mg' },
        { name: 'Diklofenak Jel', activeIngredient: 'Diklofenak', form: 'cream', strength: '%1' },
        { name: 'Dekspantenol Krem', activeIngredient: 'Dekspantenol', form: 'cream', strength: '%5' },
        { name: 'Siprofloksasin 500 mg', activeIngredient: 'Siprofloksasin', form: 'tablet', strength: '500 mg' },
      ]);
    }

    if ((await MedicalRecord.countDocuments()) === 0) {
      const done = await Appointment.find({ status: 'completed' }).sort({ date: 1 }).limit(4);
      const meds = await Medication.find().sort({ name: 1 });

      const samples = [
        { complaint: 'Göğüs ağrısı ve çarpıntı', diagnosis: 'Hipertansiyon', icd10Code: 'I10', notes: 'Tuz kısıtlaması önerildi, 2 hafta sonra kontrol.', vitals: { systolic: 145, diastolic: 92, pulse: 88, temperature: 36.6 } },
        { complaint: 'Diz ağrısı', diagnosis: 'Diz osteoartriti', icd10Code: 'M17.9', notes: 'Egzersiz ve soğuk uygulama önerildi.', vitals: { systolic: 125, diastolic: 80, pulse: 74, temperature: 36.5 } },
        { complaint: 'Cilt döküntüsü ve kaşıntı', diagnosis: 'Kontakt dermatit', icd10Code: 'L25.9', notes: 'Tetikleyici maddeden kaçınılmalı.', vitals: { systolic: 118, diastolic: 76, pulse: 70, temperature: 36.7 } },
        { complaint: 'Rutin kontrol', diagnosis: 'Sağlıklı', icd10Code: 'Z00.0', notes: 'Bir yıl sonra kontrol.', vitals: { systolic: 120, diastolic: 78, pulse: 72, temperature: 36.6 } },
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
            { medication: meds[i % meds.length]._id, dose: '1 tablet', frequency: 'Günde 2 kez', duration: '7 gün' },
          ],
          notes: 'Tok karnına alınız.',
        });
      }
      console.log('Örnek muayene kayıtları ve reçeteler eklendi');
    }

    await Appointment.insertMany(list);
    console.log('Örnek doktorlar ve randevular eklendi');
  }
}