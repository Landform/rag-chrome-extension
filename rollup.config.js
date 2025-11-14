// rollup.config.js
import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';

export default {
  input: 'src/worker/service-worker.js',
  output: {
    file: 'dist/worker.js',
    format: 'es',
    inlineDynamicImports: true  // Fixes external dependency issues
  },
  plugins: [
    nodeResolve({
      browser: true,
      preferBuiltins: false,
      exportConditions: ['browser', 'import', 'require', 'default']
    }),
    commonjs({
      include: ['node_modules/**'],
      transformMixedEsModules: true,
      esmExternals: true
    }),
    json()
  ]
};