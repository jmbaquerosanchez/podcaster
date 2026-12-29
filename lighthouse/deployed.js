import { env } from 'node:process';
import { lighthouseConfig, paths } from './config.js';

const { MEASURED_ORIGIN } = env;
if (!MEASURED_ORIGIN) throw new Error('MEASURED_ORIGIN has no address');

const { collect } = lighthouseConfig('mobile', 'warn').ci;

// A site that is already deployed, with the real answers of Apple. measure.ts uses it.
export default {
  ci: {
    collect: {
      url: paths.map((path) => new URL(path, MEASURED_ORIGIN).href),
      numberOfRuns: collect.numberOfRuns,
      chromePath: collect.chromePath,
      settings: { ...collect.settings, onlyCategories: ['performance'] },
    },
  },
};
