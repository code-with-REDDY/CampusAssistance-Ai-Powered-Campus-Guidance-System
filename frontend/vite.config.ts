import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Root is the frontend/ directory (where index.html lives)
  root: __dirname,
  // Load .env from the project root (one level up from frontend/)
  envDir: path.resolve(__dirname, ".."),
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        // Explicitly point Tailwind to its config using an absolute path,
        // so it works correctly when npm run dev is called from project root.
        tailwindcss({ config: path.resolve(__dirname, "./tailwind.config.ts") }),
        autoprefixer(),
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "../dist"),
    emptyOutDir: true,
  },
}));
