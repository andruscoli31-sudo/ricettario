import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { applica } from './comune/preferenze.ts'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import './stile/base.css'
import './stile/app.css'
import './stile/cucine.css'

applica()
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
