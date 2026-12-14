import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 상대 경로로 빌드해서 GitHub Pages 하위 경로나 미리보기 어디에 올려도 동작한다. 라우팅은 해시(#/) 방식.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  server: { host: "0.0.0.0", port: 5173, allowedHosts: true },
  test: { environment: "node" },
} as any);
