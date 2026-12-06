import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // "~/Gadgets/..." -> "<project>/src/Gadgets/..."
      "~": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "../wwwroot", // đổi thành đường dẫn thật tới thư mục tĩnh của BE
    emptyOutDir: true, // xóa file cũ trước khi ghi bản mới
  },
});
