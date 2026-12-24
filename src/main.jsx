import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Astryx's styles load first, so the site's own styles below win where they overlap
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import './styles/tokens.css'
import './styles/global.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
