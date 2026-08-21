import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slice/authSlice';
import crewReducer from './slice/crewSlice';
import assignmentReducer from './slice/assignmentSlice';
import jobRoleReducer from './slice/jobRoleSlice';
import userReducer from './slice/userSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    crew: crewReducer,
    assignment: assignmentReducer,
    jobRole: jobRoleReducer,
    user: userReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          'auth/loginSuccess',
          'auth/setUser',
          'crew/setCrews',
          'crew/addCrew',
          'crew/updateCrew',
          'assignment/setAssignments',
          'assignment/addAssignment',
          'assignment/updateAssignment',
          'jobRole/setJobRoles',
          'jobRole/addJobRole',
          'jobRole/updateJobRole',
          'user/setUsers',
          'user/addUser',
          'user/updateUser'
        ],
        ignoredActionPaths: [
          'meta.arg', 
          'payload.timestamp', 
          'payload.createdAt',
          'payload.assignmentDate',
          'payload.startDate',
          'payload.endDate'
        ],
        ignoredPaths: [
          'auth.user',
          'crew.crews',
          'assignment.assignments',
          'jobRole.jobRoles',
          'user.users'
        ],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;