import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import Contact from './Contact.jsx'

const root = document.getElementById('root')
root.firstElementChild ? hydrateRoot(root, <Contact />) : createRoot(root).render(<Contact />)
