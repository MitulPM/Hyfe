import { globSync } from 'node:fs';

// React Router emits independently lazy-loaded chunks with content-hashed
// names. Resolve one Size Limit check per built resource, not the sum of all
// routes. A missing build is an error, not an empty passing report.
export default [
  ['build/client/assets/*.js', '90 KiB'],
  ['build/client/assets/*.css', '45 KiB']
].flatMap(([pattern, limit]) => {
  const paths = globSync(pattern).sort();
  if (!paths.length) throw new Error(`Missing build assets: ${pattern}`);
  return paths.map(path => ({ path, limit, gzip: true }));
});
