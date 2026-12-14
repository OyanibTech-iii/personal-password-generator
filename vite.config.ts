import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const isExtension = mode === 'extension';

  return {
    plugins: [react()],
    base: isExtension
      ? './'
      : command === 'build'
        ? '/personal-password-generator/'
        : '/',
    publicDir: isExtension ? 'extension' : 'public',
    build: {
      outDir: isExtension ? 'dist-extension' : 'dist',
      emptyOutDir: true,
    },
  };
});
