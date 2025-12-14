import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import typescript from '@rollup/plugin-typescript'
import terser from '@rollup/plugin-terser'

export default {
  input: 'src/core/index.ts',
  output: [
    {
      file: 'dist/web-sdk.js',
      format: 'umd',
      name: 'YuDataWebSDK',
      sourcemap: true
    },
    {
      file: 'dist/web-sdk.min.js',
      format: 'umd',
      name: 'YuDataWebSDK',
      sourcemap: true,
      plugins: [terser()]
    },
    {
      file: 'dist/web-sdk.esm.js',
      format: 'esm',
      sourcemap: true
    }
  ],
  plugins: [
    resolve(),
    commonjs(),
    typescript({ tsconfig: './tsconfig.json' })
  ]
}
