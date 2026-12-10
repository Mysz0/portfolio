import React from 'react'
import { createRoot } from 'react-dom/client'
import FidgetPage from './components/FidgetPage'
import './index.css'
import './lenis'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <FidgetPage />
  </React.StrictMode>
)
