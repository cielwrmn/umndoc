import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Crew } from '../../firebase/services';

interface CrewState {
  crews: Crew[];
  loading: boolean;
  error: string | null;
}

const initialState: CrewState = {
  crews: [],
  loading: false,
  error: null,
};

const crewSlice = createSlice({
  name: 'crew',
  initialState,
  reducers: {
    setCrews: (state, action: PayloadAction<Crew[]>) => {
      state.crews = action.payload;
    },
    addCrew: (state, action: PayloadAction<Crew>) => {
      state.crews.push(action.payload);
    },
    updateCrew: (state, action: PayloadAction<Crew>) => {
      const index = state.crews.findIndex(crew => crew.id === action.payload.id);
      if (index !== -1) {
        state.crews[index] = action.payload;
      }
    },
    deleteCrew: (state, action: PayloadAction<string>) => {
      state.crews = state.crews.filter(crew => crew.id !== action.payload);
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setCrews, addCrew, updateCrew, deleteCrew, setLoading, setError } = crewSlice.actions;
export default crewSlice.reducer;