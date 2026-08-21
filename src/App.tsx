import { HashRouter} from 'react-router-dom'
import { NavBar } from './components/NavBar'
import { Provider } from 'react-redux'
import { store } from './utils/redux/store'
import './App.css'
import { MainRoutes } from './components'
import { Toaster } from 'react-hot-toast'

function App() {
  return (
    <Provider store={store}>
      <div className='App'>
        <Toaster position="top-right" />
        <HashRouter>
          <NavBar />
          <MainRoutes />
        </HashRouter>
      </div>
    </Provider>
  )
}

export default App