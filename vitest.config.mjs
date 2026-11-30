import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    testTimeout: 20_000,
    // Las pruebas de reglas comparten el emulador: una tras otra.
    fileParallelism: false,
  },
});
