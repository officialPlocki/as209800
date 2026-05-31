import nextEnv from "@next/env";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { parse } from "node:url";
import next from "next";
import downtimeTracker from "./lib/downtime-tracker.js";

nextEnv.loadEnvConfig(process.cwd());

function resolveDevFlag() {
  if (process.argv.includes("--dev")) return true;
  if (process.argv.includes("--prod")) return false;
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.NODE_ENV === "development") return true;
  // PM2 o. Ä. ohne NODE_ENV: mit vorhandenem Build sonst fälschlich Dev (webpack-hmr in „Prod“).
  try {
    if (existsSync(join(process.cwd(), ".next", "BUILD_ID"))) {
      if (!process.env.NODE_ENV) {
        console.warn(
          "[server] NODE_ENV nicht gesetzt — Produktionsmodus wegen .next/BUILD_ID. Bitte NODE_ENV=production oder Start mit --prod (npm start)."
        );
      }
      return false;
    }
  } catch {
    /* ignore */
  }
  return true;
}

async function start() {
  const dev = resolveDevFlag();

  // Next/Dev-Overlay verlangen echtes production, sonst würden weiter Dev-Bundles (z. B. webpack-hmr) gezogen.
  if (!dev) {
    process.env.NODE_ENV = "production";
  }
  const listenHost = process.env.LISTEN_HOSTNAME ?? "0.0.0.0";
  const internalHost = process.env.NEXT_INTERNAL_HOSTNAME ?? "127.0.0.1";
  const port = Number(process.env.PORT || 3001);

  if (!process.env.__NEXT_PRIVATE_ORIGIN) {
    process.env.__NEXT_PRIVATE_ORIGIN = `http://${internalHost}:${port}`;
  }

  let handle;
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url || "", true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("[server] request error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("internal server error");
      }
    }
  });

  const app = next({ dev, hostname: internalHost, port, httpServer });
  handle = app.getRequestHandler();

  await app.prepare();
  downtimeTracker.startDowntimeTracker();

  httpServer.keepAliveTimeout = Number(process.env.KEEP_ALIVE_TIMEOUT_MS ?? 120_000);
  httpServer.headersTimeout = Number(process.env.HEADERS_TIMEOUT_MS ?? httpServer.keepAliveTimeout + 5_000);

  await new Promise((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(port, listenHost, () => {
      httpServer.off("error", reject);
      resolve();
    });
  });

  const mode = dev ? "dev" : "prod";
  console.log(
    `> Custom Next server (${mode}) listening on http://${listenHost}:${port} (internal ${internalHost})`
  );
  if (dev) {
    console.warn(
      "[server] DEV: webpack-hmr verlangt einen WebSocket. Hinter nginx/Proxy bitte Upgrade + Connection forwarden (Snippet: infra/nginx-next-dev-webpack-hmr.include). Produktion ohne HMR: NODE_ENV=production + build, kein --dev."
    );
  }
}

start().catch((err) => {
  console.error("[server] Next.js prepare/start failed:", err);
  process.exit(1);
});
