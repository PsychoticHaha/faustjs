import { setConfig } from '@fulldigits-dev/faustwp-core';
import templates from './wp-templates';
import possibleTypes from './possibleTypes.json';

/**
 * @type {import('@fulldigits-dev/faustwp-core').FaustConfig}
 **/
export default setConfig({
  templates,
  plugins: [],
  possibleTypes,
});
