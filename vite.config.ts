import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist/client" },
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
  // Git worktrees live here, and each one runs its own tests.
  test: { exclude: [...configDefaults.exclude, ".claude/worktrees/**"] },
});
