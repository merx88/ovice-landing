import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** The 3D libraries in files of their own, so a new version of the page leaves them in the visitor's cache. */
function vendorChunk(id: string): string | undefined {
  if (!id.includes('/node_modules/')) return undefined
  if (id.includes('/node_modules/three/build/three.core.')) return 'three-core'
  if (id.includes('/node_modules/three/')) return 'three'
  if (id.includes('/node_modules/@react-three/')) return 'react-three'
  if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
  return undefined
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { rollupOptions: { output: { manualChunks: vendorChunk } } },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom', setupFiles: 'src/test/setup.ts' },
})
