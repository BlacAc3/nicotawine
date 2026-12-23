import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const root = document.getElementById('root')
root.firstElementChild ? hydrateRoot(root, <App />) : createRoot(root).render(<App />) // a built page already holds its text
