import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Fixed host and port: the check scripts in scripts/ expect http://127.0.0.1:5180.
const server = { host: '127.0.0.1', port: 5180, strictPort: true }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
})
