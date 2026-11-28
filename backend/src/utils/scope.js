export default function scope(req) {
  const { role, doctor, patient } = req.user;
  if (role === 'doctor') return doctor ? { doctor } : null;
  if (role === 'patient') return patient ? { patient } : null;
  return {}; // admin
}