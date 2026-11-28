import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

const message = (err, fallback) => err.response?.data?.message || fallback

export const fetchPatients = createAsyncThunk(
  'patients/fetch',
  async (search = '', { rejectWithValue }) => {
    try {
      const { data } = await api.get('/patients', {
        params: search ? { search } : {},
      })
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Patients could not be loaded'))
    }
  }
)

export const createPatient = createAsyncThunk(
  'patients/create',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/patients', body)
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Patient could not be added'))
    }
  }
)

export const updatePatient = createAsyncThunk(
  'patients/update',
  async ({ id, ...body }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/patients/${id}`, body)
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Patient could not be updated'))
    }
  }
)

export const deletePatient = createAsyncThunk(
  'patients/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/patients/${id}`)
      return id
    } catch (err) {
      return rejectWithValue(message(err, 'Patient could not be deleted'))
    }
  }
)

const patientsSlice = createSlice({
  name: 'patients',
  initialState: { items: [], loading: false, error: null },
  reducers: {
    clearError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPatients.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPatients.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchPatients.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createPatient.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(updatePatient.fulfilled, (state, action) => {
        const i = state.items.findIndex((p) => p._id === action.payload._id)
        if (i !== -1) state.items[i] = action.payload
      })
      .addCase(deletePatient.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p._id !== action.payload)
      })
      .addCase(deletePatient.rejected, (state, action) => {
        state.error = action.payload
      })
  },
})

export const { clearError } = patientsSlice.actions
export default patientsSlice.reducer