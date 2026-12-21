import { lighthouseConfig } from './config.js';

// On desktop the scores have to be met, or the command fails.
export default lighthouseConfig('desktop', 'error');
