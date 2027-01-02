import { defineConfig } from 'vite'

const jsx = { runtime: 'automatic', importSource: 'preact' }

export default defineConfig({
  oxc: { jsx },
  optimizeDeps: { rolldownOptions: { transform: { jsx } } }, // The dev server's dependency scan ignores oxc.
})
