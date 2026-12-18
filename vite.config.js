import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // Diagnostic build only: retain readable call sites and source maps so
  // runtime errors can be traced to the original module and source line.
  build: {
    minify: false,
    sourcemap: true
  }
});
