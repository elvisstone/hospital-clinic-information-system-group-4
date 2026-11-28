// Kullanım: node scripts/smoke-test.mjs http://localhost:3000
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '')

let passed = 0
let failed = 0

function check(name, ok, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS  ${name}`)
  } else {
    failed++
    console.log(`  FAIL  ${name} ${detail}`)
  }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    // boş cevap
  }
  return { status: res.status, data }
}

async function login(username, password) {
  const { status, data } = await call('POST', '/auth/login', { body: { username, password } })
  return { status, token: data?.token, role: data?.user?.role }
}

const list = (r) => (Array.isArray(r.data) ? r.data : [])

// Bir sonraki hafta içi günün tarihi (doktor çalışma saatleri hafta içi)
function nextWeekday() {
  for (let i = 1; i <= 7; i++) {
    const dateStr = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10)
    const day = new Date(`${dateStr}T12:00:00+03:00`).getUTCDay()
    if (day >= 1 && day <= 5) return dateStr
  }
}

console.log(`\nTest edilen adres: ${base}\n`)

console.log('Web sitesi')
try {
  const res = await fetch(base)
  const html = await res.text()
  check('Ana sayfa açılıyor', res.status === 200 && html.includes('<div id="root">'), `(status ${res.status})`)
} catch (err) {
  check('Ana sayfa açılıyor', false, `(${err.message})`)
  console.log('\nSunucuya ulaşılamadı, testler durduruldu.')
  process.exit(1)
}

console.log('\nGiriş ve roller')
const admin = await login('admin', 'admin123')
const doctor = await login('doctor', 'doctor123')
const reception = await login('reception', 'reception123')
const patient = await login('patient', 'patient123')
check('admin girişi', admin.status === 200 && admin.role === 'admin')
check('doctor girişi', doctor.status === 200 && doctor.role === 'doctor')
check('receptionist girişi', reception.status === 200 && reception.role === 'receptionist')
check('patient girişi', patient.status === 200 && patient.role === 'patient')
check('yanlış şifre reddediliyor (401)', (await login('admin', 'yanlis')).status === 401)
check('token olmadan liste reddediliyor (401)', (await call('GET', '/patients')).status === 401)

console.log('\nVeri erişimi (kim neyi görüyor)')
const adminPatients = list(await call('GET', '/patients', { token: admin.token }))
const doctorPatients = list(await call('GET', '/patients', { token: doctor.token }))
const receptionPatients = list(await call('GET', '/patients', { token: reception.token }))
const patientPatients = list(await call('GET', '/patients', { token: patient.token }))
check('admin tüm hastaları görüyor', adminPatients.length >= 3, `(${adminPatients.length} kayıt)`)
check('resepsiyonist tüm hastaları görüyor', receptionPatients.length === adminPatients.length)
check(
  'doktor sadece randevusu olan hastaları görüyor',
  doctorPatients.length > 0 && doctorPatients.length < adminPatients.length,
  `(doktor ${doctorPatients.length}, admin ${adminPatients.length})`
)
check('hasta sadece kendi kaydını görüyor', patientPatients.length === 1, `(${patientPatients.length} kayıt)`)

const apptAdmin = list(await call('GET', '/appointments', { token: admin.token }))
const apptDoctor = list(await call('GET', '/appointments', { token: doctor.token }))
const apptPatient = list(await call('GET', '/appointments', { token: patient.token }))
check('admin tüm randevuları görüyor', apptAdmin.length > 0)
check('doktor sadece kendi randevularını görüyor', apptDoctor.length > 0 && apptDoctor.length < apptAdmin.length)
check('hasta sadece kendi randevularını görüyor', apptPatient.length > 0 && apptPatient.length < apptAdmin.length)

console.log('\nYetki kuralları')
const someId = adminPatients[0]?._id
check('resepsiyonist muayene kayıtlarına erişemiyor (403)', (await call('GET', '/medical-records', { token: reception.token })).status === 403)
check('hasta muayene kayıtlarını görebiliyor (200)', (await call('GET', '/medical-records', { token: patient.token })).status === 200)
check('admin muayene kaydı yazamıyor (403)', (await call('POST', '/medical-records', { token: admin.token, body: {} })).status === 403)
check('doktor hasta silemiyor (403)', (await call('DELETE', `/patients/${someId}`, { token: doctor.token })).status === 403)
check('resepsiyonist hasta silemiyor (403)', (await call('DELETE', `/patients/${someId}`, { token: reception.token })).status === 403)
check('hasta yeni hasta ekleyemiyor (403)', (await call('POST', '/patients', { token: patient.token, body: {} })).status === 403)
check('doktor ilaç kataloğunu görebiliyor (200)', (await call('GET', '/medications', { token: doctor.token })).status === 200)
check('doktor ilaç ekleyemiyor (403)', (await call('POST', '/medications', { token: doctor.token, body: { name: 'x' } })).status === 403)

console.log('\nEkleme, güncelleme, silme (admin)')
const nationalId = String(Date.now())
const patientBody = { fullName: 'Smoke Test', nationalId, birthDate: '1990-01-01', gender: 'other' }
const created = await call('POST', '/patients', { token: admin.token, body: patientBody })
check('hasta ekleme (201)', created.status === 201)
check('aynı TC ile ikinci kayıt engelleniyor (409)', (await call('POST', '/patients', { token: admin.token, body: patientBody })).status === 409)
check('eksik alanlı kayıt reddediliyor (400)', (await call('POST', '/patients', { token: admin.token, body: { nationalId: '1' } })).status === 400)
const newId = created.data?._id
const updated = await call('PUT', `/patients/${newId}`, { token: admin.token, body: { phone: '05550001122' } })
check('hasta güncelleme (200)', updated.status === 200 && updated.data?.phone === '05550001122')
check('hasta silme (200)', (await call('DELETE', `/patients/${newId}`, { token: admin.token })).status === 200)

console.log('\nKayıt (register)')
const username = `smoke${Date.now()}`
const reg = await call('POST', '/auth/register', {
  body: {
    fullName: 'Smoke Hasta',
    username,
    password: '123456',
    nationalId: String(Date.now() + 1),
    birthDate: '1995-05-05',
    gender: 'female',
    role: 'admin', // yok sayılmalı
  },
})
check('kayıt oluşuyor (201)', reg.status === 201)
const newUser = await login(username, '123456')
check('kayıt olan kullanıcı "patient" rolünde (role alanı yok sayıldı)', newUser.role === 'patient')
const own = list(await call('GET', '/patients', { token: newUser.token }))
check('yeni kullanıcı sadece kendi kaydını görüyor', own.length === 1)
if (own[0]) await call('DELETE', `/patients/${own[0]._id}`, { token: admin.token }) // temizlik

console.log('\nRandevu')
const doctors = (await call('GET', '/doctors', { token: patient.token })).data
const doctorId = Array.isArray(doctors) ? doctors[0]?._id : undefined
const date = nextWeekday()
const slotRes = await call('GET', `/doctors/${doctorId}/slots?date=${date}`, { token: patient.token })
const slots = slotRes.data?.slots || []
check('doktorun boş saatleri listeleniyor', slots.length > 0, `(${date})`)

const book = await call('POST', '/appointments', {
  token: patient.token,
  body: { doctor: doctorId, date: slots[0], reason: 'Smoke test' },
})
check('hasta randevu alabiliyor (201)', book.status === 201)
const again = await call('POST', '/appointments', {
  token: patient.token,
  body: { doctor: doctorId, date: slots[0] },
})
check('aynı saate ikinci randevu engelleniyor (409)', again.status === 409)
const apptId = book.data?._id
check(
  'hasta randevuyu "tamamlandı" yapamıyor (403)',
  (await call('PUT', `/appointments/${apptId}`, { token: patient.token, body: { status: 'completed' } })).status === 403
)
check(
  'hasta randevusunu iptal edebiliyor (200)',
  (await call('PUT', `/appointments/${apptId}`, { token: patient.token, body: { status: 'cancelled' } })).status === 200
)

console.log(`\nSonuç: ${passed} başarılı, ${failed} başarısız\n`)
process.exit(failed ? 1 : 0)