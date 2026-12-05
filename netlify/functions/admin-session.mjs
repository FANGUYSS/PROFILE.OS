import { isAdminRequest } from "./shared-auth.mjs";

export default async (request) => {
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const authenticated = await isAdminRequest(request);
  return Response.json({ authenticated }, { headers: { "cache-control": "no-store" } });
};
