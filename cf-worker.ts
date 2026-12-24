// Cloudflare entry point. Pages, images and scripts are static files that Cloudflare
// serves without running this code; only /api/* and the cron trigger get here.
// The handlers are the same files Vercel uses.
import { POST as batchLicense } from "./src/app/api/batch/license/route.api";
import { POST as feedback } from "./src/app/api/feedback/route.api";
import { GET as keepAlive } from "./src/app/api/keep-alive/route.api";
import { POST as proWaitlist } from "./src/app/api/pro-waitlist/route.api";

type Env = { ASSETS: { fetch(request: Request): Promise<Response> }; CRON_SECRET?: string };
type Handler = (request: Request) => Promise<Response>;

const routes: Record<string, { method: "GET" | "POST"; handler: Handler }> = {
  "/api/batch/license": { method: "POST", handler: batchLicense },
  "/api/feedback": { method: "POST", handler: feedback },
  "/api/keep-alive": { method: "GET", handler: keepAlive },
  "/api/pro-waitlist": { method: "POST", handler: proWaitlist },
};

/**
 * The handlers read their settings from process.env. Providing just that, instead of
 * turning on Cloudflare's Node.js compatibility, keeps CPU time per request at 1-3 ms;
 * with it some requests went over the 10 ms limit of the free plan.
 */
function provideSettings(env: Env) {
  (globalThis as unknown as { process: { env: unknown } }).process = { env };
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    provideSettings(env);
    const route = routes[new URL(request.url).pathname];
    if (!route) return env.ASSETS.fetch(request); // answers with the 404 page
    if (request.method !== route.method) {
      return new Response(null, { status: 405, headers: { Allow: route.method } });
    }
    return route.handler(request);
  },

  // Replaces the Vercel cron (vercel.json) that keeps the free Supabase project awake.
  async scheduled(_event: unknown, env: Env): Promise<void> {
    provideSettings(env);
    const headers: Record<string, string> = env.CRON_SECRET ? { authorization: `Bearer ${env.CRON_SECRET}` } : {};
    const response = await keepAlive(new Request("https://epubcoverchanger.com/api/keep-alive", { headers }));
    console.log(`keep-alive cron: ${response.status}`);
  },
};

export default worker;
