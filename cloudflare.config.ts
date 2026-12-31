import { defineConfig } from "cf/config";

export default defineConfig({
  name: "clinica-lumina-demo",
  compatibilityDate: "2026-12-31",
  assets: {
    directory: "./dist/clinica-lumina",
    htmlHandling: "auto-trailing-slash",
    notFoundHandling: "404-page",
  },
  observability: {
    enabled: true,
    traces: {
      enabled: true,
    },
  },
});
