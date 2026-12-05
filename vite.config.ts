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
          'undang-verifier-sim': [
            './src/core/verifier.ts',
            './src/core/simulator.ts',
            './src/core/formatter.ts'
          ],
          'undang-codegen': [
            './src/core/codegen/legal-doc.ts',
            './src/core/codegen/ics.ts',
            './src/core/codegen/svg-graph.ts'
          ],
          'undang-presets': ['./src/presets/index.ts']
        }
      }
    }
  }
});
