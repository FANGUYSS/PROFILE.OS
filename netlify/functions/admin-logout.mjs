export default async (request) => {
  const secureFlag = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return new Response(null, {
    status: 204,
    headers: { "set-cookie": `profile_admin=; HttpOnly${secureFlag}; SameSite=Strict; Path=/; Max-Age=0` }
  });
};
