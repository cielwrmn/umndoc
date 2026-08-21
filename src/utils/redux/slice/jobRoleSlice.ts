import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { JobRole } from '../../firebase/services';

interface JobRoleState {
  jobRoles: JobRole[];
  loading: boolean;
  error: string | null;
}

const initialState: JobRoleState = {
  jobRoles: [],
  loading: false,
  error: null,
};

const jobRoleSlice = createSlice({
  name: 'jobRole',
  initialState,
  reducers: {
    setJobRoles: (state, action: PayloadAction<JobRole[]>) => {
      state.jobRoles = action.payload;
    },
    addJobRole: (state, action: PayloadAction<JobRole>) => {
      state.jobRoles.push(action.payload);
    },
    updateJobRole: (state, action: PayloadAction<JobRole>) => {
      const index = state.jobRoles.findIndex(jobRole => jobRole.id === action.payload.id);
      if (index !== -1) {
        state.jobRoles[index] = action.payload;
      }
    },
    deleteJobRole: (state, action: PayloadAction<string>) => {
      state.jobRoles = state.jobRoles.filter(jobRole => jobRole.id !== action.payload);
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { 
  setJobRoles, 
  addJobRole, 
  updateJobRole, 
  deleteJobRole, 
  setLoading, 
  setError 
} = jobRoleSlice.actions;

export default jobRoleSlice.reducer;