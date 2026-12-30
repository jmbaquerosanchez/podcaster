/** @type {import('size-limit').SizeLimitConfig} */
export default [
  {
    name: 'JavaScript',
    path: 'build/client/**/*.js',
    // The ceiling for the finished app, not a limit fitted to what there is now.
    limit: '120 kB',
    gzip: true,
  },
];
