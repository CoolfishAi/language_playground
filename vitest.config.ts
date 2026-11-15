import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Media/CLI tests spawn ffmpeg, ffprobe and Node child processes, and several
  // waitFor assertions depend on animation-frame timing. Full parallelism on an
  // 8-core machine starves both, causing unrelated timeouts; 2 workers keeps the
  // whole suite deterministic without weakening any assertion.
  test: { environment: "happy-dom", setupFiles: ["./tests/setup.ts"], include: ["tests/{unit,integration}/**/*.test.{ts,tsx}"], maxWorkers: 2 },
});
