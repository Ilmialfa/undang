import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          'undang-lexer-parser': [
            './src/core/hash.ts',
            './src/core/rational.ts',
            './src/core/terbilang.ts',
            './src/core/lexer.ts',
            './src/core/parser.ts'
          ],
          'undang-verifier-a': ['./src/core/verifier.ts'],
          'undang-verifier-b': ['./src/core/verifier-norma.ts'],
          'undang-sim-fmt': ['./src/core/simulator.ts', './src/core/formatter.ts'],
          'undang-doc-frag': ['./src/core/codegen/legal-doc-fragment.ts'],
          'undang-doc-full': ['./src/core/codegen/legal-doc.ts'],
          'undang-ics-svg': ['./src/core/codegen/ics.ts', './src/core/codegen/svg-graph.ts'],
          'undang-p1': ['./src/presets/p1.ts'],
          'undang-p2': ['./src/presets/p2.ts'],
          'undang-p3': ['./src/presets/p3.ts'],
          'undang-p4': ['./src/presets/p4.ts'],
          'undang-web-panels': ['./src/web/render-panels.ts'],
          'undang-web-sim': ['./src/web/render-sim.ts'],
          'undang-web-spec': ['./src/web/spec-tab.ts', './src/web/url-state.ts']
        }
      }
    }
  }
});
