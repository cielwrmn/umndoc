// utils/redux/slice/authSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { authService, User } from '../../firebase/services'

interface AuthState {
  user: User | null
  token: string | null
  expiry: number | null
  loading: boolean
  error: string | null
}

const initialState: AuthState = {
  user: null,
  token: null,
  expiry: null,
  loading: false,
  error: null,
}

// Check localStorage untuk auto login
const storedUser = authService.getCurrentUser()
const storedToken = authService.getToken()
const storedExpiry = localStorage.getItem('auth_expiry')

if (storedUser && storedToken && storedExpiry) {
  initialState.user = storedUser
  initialState.token = storedToken
  initialState.expiry = parseInt(storedExpiry)
}

// Login thunk
export const login = createAsyncThunk(
  'auth/login',
  async ({ username, password }: { username: string; password: string }) => {
    const response = await authService.login(username, password)
    return response
  }
)

// Logout thunk
export const logout = createAsyncThunk('auth/logout', async () => {
  authService.logout()
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
    refreshToken: (state) => {
      const refreshed = authService.refreshSession()
      if (refreshed) {
        const user = authService.getCurrentUser()
        const token = authService.getToken()
        const expiry = localStorage.getItem('auth_expiry')
        
        if (user && token && expiry) {
          state.user = user
          state.token = token
          state.expiry = parseInt(expiry)
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
        state.expiry = action.payload.expiry
        state.error = null
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Login failed'
        state.user = null
        state.token = null
        state.expiry = null
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null
        state.token = null
        state.expiry = null
        state.error = null
      })
  },
})

export const { setUser, clearError, refreshToken } = authSlice.actions
export default authSlice.reducer