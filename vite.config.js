import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' 덕분에 GitHub Pages 하위 경로(/health-log/)에서도 그대로 동작해요.
export default defineConfig({
  plugins: [react()],
  base: './',
})
