import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { setUnauthorizedHandler } from './api/client'
import { store } from './store'
import { sessionExpired } from './store/slices/authSlice'
import { clearStoredAuth } from './utils/authStorage'
import './index.css'
import App from './App.jsx'

setUnauthorizedHandler(() => {
    clearStoredAuth()
    store.dispatch(sessionExpired())
})

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <Provider store={store}>
            <App />
        </Provider>
    </StrictMode>,
)
