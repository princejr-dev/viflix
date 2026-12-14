import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite"; // garde tes plugins actuels

export default defineConfig({
  plugins: [react(), tailwindcss()], // ne touche pas à tes plugins existants
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "firebase",
              test: /node_modules[\\/]firebase/,
            },
            {
              name: "vendor",
              test: /node_modules[\\/](react|react-dom|react-router)/,
            },
          ],
        },
      },
    },
  },
});
