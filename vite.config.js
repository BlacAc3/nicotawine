import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import slimThree from './tools/slim-three.js'
import prerender from './tools/prerender.js'

// `npm run phone` serves over https: phones only share shake and tilt with secure pages.
export default defineConfig(({ mode }) => ({
  plugins: [slimThree(), react(), tailwindcss(), prerender(), mode === 'phone' && basicSsl()],
  build: {
    target: 'es2022', // every browser since 2022, so nothing is rewritten into longer, older code
    rolldownOptions: { input: ['index.html', 'contact/index.html', 'cellar/index.html'], output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } },
  },
}))
