import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './styles/base.css'
import './styles/borrower.css'
import './styles/staff.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
