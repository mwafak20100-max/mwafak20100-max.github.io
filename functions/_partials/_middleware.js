/* /_partials/* holds the nav fragments (sitenav.html, sitenav-en.html) that the
   sync scripts read from the repository at build time. They are not pages, so
   nothing under /_partials/ is ever served: every request there is a 404. */
export async function onRequest() {
  return new Response("Not found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "x-robots-tag": "noindex",
      "cache-control": "no-store"
    }
  });
}
