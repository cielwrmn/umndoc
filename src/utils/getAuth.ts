import { useSelector } from 'react-redux'
import { RootState } from '../utils/redux/store'
import { authService } from '../utils/firebase/services' // Import authService jika perlu

export const useAuth = () => {
  // Get auth state dari Redux store
  const authState = useSelector((state: RootState) => state.auth)
  
  // Atau jika ingin combine dengan localStorage check:
  const currentUser = authService.getCurrentUser() // Dari localStorage
  
  // Option 1: Hanya dari Redux
  // return {
  //   isAuthenticated: authState.user !== null && authState.token !== null,
  //   user: authState.user,
  //   token: authState.token
  // }
  
  // Option 2: Combine Redux + localStorage (lebih aman)
  return {
    isAuthenticated: currentUser !== null && authState.token !== null,
    user: currentUser || authState.user,
    token: authState.token || localStorage.getItem('auth_token'),
    isLoading: authState.loading
  }
}