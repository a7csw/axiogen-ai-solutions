import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/**
 * Dev only: serves GET /api/nova/squad from api/nova/squad.ts so the
 * /demo/novaestate page works under `npm run dev`. Vercel serves api/ in
 * previews and production. The webhook is not served here: Vapi needs a
 * public URL for tool calls, so set NOVA_PUBLIC_BASE_URL to a preview.
 */
function novaApiDev(): Plugin {
  return {
    name: "nova-api-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        if (req.method !== "GET" || !/^\/api\/nova\/squad(\?|$)/.test(url)) return next();
        try {
          const mod = await server.ssrLoadModule("/api/nova/squad.ts");
          const response: Response = await mod.default.fetch(new Request(`http://${req.headers.host}${url}`));
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          next(e);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  if (mode === "development") {
    // Server-side variables for the dev middleware. Only VITE_* ever reach the browser.
    const env = loadEnv(mode, process.cwd(), "");
    for (const [k, v] of Object.entries(env)) if (!k.startsWith("VITE_") && !(k in process.env)) process.env[k] = v;
  }
  return {
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [react(), novaApiDev()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
