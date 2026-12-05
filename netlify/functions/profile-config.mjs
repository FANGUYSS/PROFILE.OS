import { getStore } from "@netlify/blobs";
import { isAdminRequest } from "./shared-auth.mjs";

const sameOrigin = (request) => { const origin=request.headers.get("origin"); if(!origin)return true; try{return new URL(origin).host===new URL(request.url).host;}catch{return false;} };
const store = getStore("profile-os-global");
const defaults = {
  dark: true, brightness: 85, volume: 65,
  lockWallpaper: "nocturne", homeWallpaper: "aurora",
  customIcons: {}, iconPackVersion: 1, customApps: [], customSongs: [],
  lockMedia: null, homeMedia: null, bootMedia: null,
  updatedAt: null
};

export default async (request) => {
  if (request.method === "GET") {
    const config = await store.get("config", { type: "json" });
    return Response.json({ ...defaults, ...(config || {}) }, {
      headers: { "cache-control": "no-store" }
    });
  }
  if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
  if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
  if (!(await isAdminRequest(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let incoming;
  try { incoming = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const allowed = ["dark","brightness","volume","lockWallpaper","homeWallpaper","customIcons","iconPackVersion","customApps","customSongs","lockMedia","homeMedia","bootMedia"];
  const current = { ...defaults, ...(await store.get("config", { type: "json" }) || {}) };
  for (const key of allowed) {
    if (!(key in incoming)) continue;
    if (key === "brightness" && typeof incoming[key] === "number") {
      current[key] = Math.min(100, Math.max(45, incoming[key]));
    } else if (key === "volume" && typeof incoming[key] === "number") {
      current[key] = Math.min(100, Math.max(0, incoming[key]));
    } else if (key === "customApps" && Array.isArray(incoming[key])) {
      current[key] = incoming[key].filter(
        (app) => app && typeof app.name === "string" && typeof app.url === "string" && /^https?:\/\//i.test(app.url.trim())
      );
    } else {
      current[key] = incoming[key];
    }
  }
  current.updatedAt = new Date().toISOString();
  await store.setJSON("config", current);
  return Response.json({ ok: true, updatedAt: current.updatedAt });
};
