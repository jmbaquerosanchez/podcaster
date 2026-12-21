/** @type {import('size-limit').SizeLimitConfig} */
export default [
  {
    name: 'JavaScript',
    path: 'dist/**/*.js',
    // The ceiling for the finished app, not a limit fitted to what there is now.
    limit: '130 kB',
    gzip: true,
  },
];
