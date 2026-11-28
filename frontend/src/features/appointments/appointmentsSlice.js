import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

const message = (err, fallback) => err.response?.data?.message || fallback
const byDateDesc = (a, b) => new Date(b.date) - new Date(a.date)

export const fetchAppointments = createAsyncThunk(
  'appointments/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/appointments')
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Appointments could not be loaded'))
    }
  }
)

export const fetchDoctors = createAsyncThunk(
  'appointments/fetchDoctors',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/doctors')
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Doctors could not be loaded'))
    }
  }
)

export const createAppointment = createAsyncThunk(
  'appointments/create',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/appointments', body)
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Appointment could not be booked'))
    }
  }
)

export const updateAppointment = createAsyncThunk(
  'appointments/update',
  async ({ id, ...body }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/appointments/${id}`, body)
      return data
    } catch (err) {
      return rejectWithValue(message(err, 'Appointment could not be updated'))
    }
  }
)

export const deleteAppointment = createAsyncThunk(
  'appointments/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/appointments/${id}`)
      return id
    } catch (err) {
      return rejectWithValue(message(err, 'Appointment could not be deleted'))
    }
  }
)

const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState: { items: [], doctors: [], loading: false, error: null },
  reducers: {
    clearAppointmentsError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppointments.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.doctors = action.payload
      })
      .addCase(createAppointment.fulfilled, (state, action) => {
        state.items.push(action.payload)
        state.items.sort(byDateDesc)
      })
      .addCase(updateAppointment.fulfilled, (state, action) => {
        const i = state.items.findIndex((a) => a._id === action.payload._id)
        if (i !== -1) state.items[i] = action.payload
      })
      .addCase(updateAppointment.rejected, (state, action) => {
        state.error = action.payload
      })
      .addCase(deleteAppointment.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a._id !== action.payload)
      })
      .addCase(deleteAppointment.rejected, (state, action) => {
        state.error = action.payload
      })
  },
})

export const { clearAppointmentsError } = appointmentsSlice.actions
export default appointmentsSlice.reducer