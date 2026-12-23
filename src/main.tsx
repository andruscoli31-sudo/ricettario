import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { applica } from './comune/preferenze.ts'
import './comune/base.css'

applica()
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
