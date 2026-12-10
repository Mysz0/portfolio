import React from 'react'
import { createRoot } from 'react-dom/client'
import PeekPage from './components/PeekPage'
import './index.css'
import './lenis'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PeekPage />
  </React.StrictMode>
)
