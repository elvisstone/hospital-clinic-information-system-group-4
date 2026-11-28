import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

const thunk = (type, request, fallback) =>
  createAsyncThunk(`clinical/${type}`, async (arg, { rejectWithValue }) => {
    try {
      return await request(arg)
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || fallback)
    }
  })

// Muayene kayıtları
export const fetchRecords = thunk(
  'fetchRecords',
  async () => (await api.get('/medical-records')).data,
  'Medical records could not be loaded'
)
export const createRecord = thunk(
  'createRecord',
  async (body) => (await api.post('/medical-records', body)).data,
  'Medical record could not be saved'
)
export const updateRecord = thunk(
  'updateRecord',
  async ({ id, ...body }) => (await api.put(`/medical-records/${id}`, body)).data,
  'Medical record could not be updated'
)
export const deleteRecord = thunk(
  'deleteRecord',
  async (id) => {
    await api.delete(`/medical-records/${id}`)
    return id
  },
  'Medical record could not be deleted'
)

// Reçeteler
export const fetchPrescriptions = thunk(
  'fetchPrescriptions',
  async () => (await api.get('/prescriptions')).data,
  'Prescriptions could not be loaded'
)
export const createPrescription = thunk(
  'createPrescription',
  async (body) => (await api.post('/prescriptions', body)).data,
  'Prescription could not be saved'
)
export const updatePrescription = thunk(
  'updatePrescription',
  async ({ id, ...body }) => (await api.put(`/prescriptions/${id}`, body)).data,
  'Prescription could not be updated'
)

// İlaç kataloğu
export const fetchMedications = thunk(
  'fetchMedications',
  async () => (await api.get('/medications')).data,
  'Medications could not be loaded'
)
export const createMedication = thunk(
  'createMedication',
  async (body) => (await api.post('/medications', body)).data,
  'Medication could not be saved'
)
export const updateMedication = thunk(
  'updateMedication',
  async ({ id, ...body }) => (await api.put(`/medications/${id}`, body)).data,
  'Medication could not be updated'
)
export const deleteMedication = thunk(
  'deleteMedication',
  async (id) => {
    await api.delete(`/medications/${id}`)
    return id
  },
  'Medication could not be deleted'
)

const replace = (list, item) => {
  const i = list.findIndex((x) => x._id === item._id)
  if (i !== -1) list[i] = item
}
const byName = (a, b) => a.name.localeCompare(b.name, 'tr')

const clinicalSlice = createSlice({
  name: 'clinical',
  initialState: { records: [], prescriptions: [], medications: [], error: null },
  reducers: {
    clearClinicalError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecords.fulfilled, (state, action) => {
        state.records = action.payload
      })
      .addCase(createRecord.fulfilled, (state, action) => {
        state.records.unshift(action.payload)
      })
      .addCase(updateRecord.fulfilled, (state, action) => {
        replace(state.records, action.payload)
      })
      .addCase(deleteRecord.fulfilled, (state, action) => {
        state.records = state.records.filter((r) => r._id !== action.payload)
        state.prescriptions = state.prescriptions.filter((p) => p.medicalRecord !== action.payload)
      })
      .addCase(fetchPrescriptions.fulfilled, (state, action) => {
        state.prescriptions = action.payload
      })
      .addCase(createPrescription.fulfilled, (state, action) => {
        state.prescriptions.unshift(action.payload)
      })
      .addCase(updatePrescription.fulfilled, (state, action) => {
        replace(state.prescriptions, action.payload)
      })
      .addCase(fetchMedications.fulfilled, (state, action) => {
        state.medications = action.payload
      })
      .addCase(createMedication.fulfilled, (state, action) => {
        state.medications.push(action.payload)
        state.medications.sort(byName)
      })
      .addCase(updateMedication.fulfilled, (state, action) => {
        replace(state.medications, action.payload)
        state.medications.sort(byName)
      })
      .addCase(deleteMedication.fulfilled, (state, action) => {
        state.medications = state.medications.filter((m) => m._id !== action.payload)
      })
      // Kaydetme (create) hataları formda gösterilir, diğer hatalar sayfada pop-up olur
      .addMatcher(
        (action) =>
          action.type.startsWith('clinical/') &&
          action.type.endsWith('/rejected') &&
          !action.type.includes('/create'),
        (state, action) => {
          state.error = action.payload
        }
      )
  },
})

export const { clearClinicalError } = clinicalSlice.actions
export default clinicalSlice.reducer