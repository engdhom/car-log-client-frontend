import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    // The component package is linked from ../package; use one copy of React.
    resolve: { dedupe: ['react', 'react-dom'] },
    server: {
      proxy: {
        // The Client API (backend/src/CarLog.Client.Api) runs on 5210 in development.
        '/api': environment.API_PROXY_TARGET ?? 'http://localhost:5210',
      },
    },
  }
})
