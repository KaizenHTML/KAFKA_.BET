import { StrictMode } from 'react'
import { Toaster } from 'sonner'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

import './fonts.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Toaster position="top-right" richColors />
    <App />
  </StrictMode>,
)
