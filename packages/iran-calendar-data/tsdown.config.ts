import { defineConfig } from 'tsdown';

/** The workspace packages become part of the bundle, so that the published package needs no others. */
export default defineConfig({
  entry: 'src/index.ts',
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  dts: { tsc: { eager: true } },
  fixedExtension: false,
});
