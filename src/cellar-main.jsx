import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import Cellar from './Cellar.jsx'

const root = document.getElementById('root')
root.firstElementChild ? hydrateRoot(root, <Cellar />) : createRoot(root).render(<Cellar />)
