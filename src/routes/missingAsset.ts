/** The files that exist are served before getting here. Without this, the others would be a page. */
export function loader() {
  return new Response('Not found', {
    status: 404,
    // It wins over the year that vercel.json gives to the files: going back to an earlier version
    // brings its files back, and whoever kept the error would not get them.
    headers: { 'Cache-Control': 'no-store' },
  });
}
