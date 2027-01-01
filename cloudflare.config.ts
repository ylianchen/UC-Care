import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    "name": "app",
    "compatibilityDate": "2026-11-23",
    "observability": {
      "enabled": true
    },
    "assets": {
      "notFoundHandling": "single-page-application"
    }
  }
} satisfies CloudflareConfig;
