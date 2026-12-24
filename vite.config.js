import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Für GitHub Pages: Passe den Pfad an deinen Repository-Namen an
// Beispiel: Wenn dein Repo "svg-art-generator" heißt, setze base: '/svg-art-generator/'
const repositoryName = 'svg-art-generator'; // <-- ÄNDERE DAS zu deinem Repo-Namen

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.NODE_ENV === 'production' ? `/${repositoryName}/` : '/',
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
  },
});
