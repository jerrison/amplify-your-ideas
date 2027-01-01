import { defineConfig, devices } from "@playwright/experimental-ct-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.tsx",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    ctViteConfig: {
      plugins: [tailwindcss()],
      // The same "@" import root as tsconfig.json's paths.
      resolve: { alias: { "@": path.resolve(__dirname) } },
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
