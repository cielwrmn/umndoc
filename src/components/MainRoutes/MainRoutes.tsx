import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoutes } from 'components';
import { 
  AssignmentManagement, 
  CrewManagement, 
  Dashboard, 
  Home,
  JobRoleManagement, 
  Login,
  SignUp,
  NotFound, 
  Register, 
  UserManagement,
  BPHManagement,
  ComingSoon
} from 'pages';

const MainRoutes = () => (
  <Routes>
    {/* 1. PUBLIC ROUTES - HARUS DULUAN */}
    <Route path="/" element={<Home />} />
    <Route path="/signup" element={<SignUp />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    
    {/* 2. ADMIN LOGIN ROUTE - Harus sebelum /umndoc/* */}
    <Route path="/umndoc/login" element={<Login />} />
    
    {/* 3. ADMIN PROTECTED ROUTES */}
    <Route path="/umndoc" element={<ProtectedRoutes />}>
      <Route index element={<Navigate replace to="/umndoc/dashboard" />} />
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="crew" element={<CrewManagement />} />
      <Route path="bph-management" element={<BPHManagement />} />
      <Route path="assignments" element={<AssignmentManagement />} />
      <Route path="job-roles" element={<JobRoleManagement />} />
      <Route path="users" element={<UserManagement />} />
    </Route>
    
    {/* 4. REDIRECT OLD ROUTES */}
    <Route path="/dashboard" element={<Navigate to="/umndoc/dashboard" replace />} />
    
    {/* 5. NOT FOUND - HARUS TERAKHIR */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default MainRoutes;