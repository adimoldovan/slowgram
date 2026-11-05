import { defineConfig } from 'vite-plus';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'child_process';
import appConfig from './config.json' with { type: 'json' };

if (!appConfig?.feed?.url) throw new Error('config.json missing feed.url');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const feedUrl = new URL(appConfig.feed.url);
const cdnOrigin = escapeRe(feedUrl.origin);
const feedFile = escapeRe(feedUrl.pathname.replace(/^\//, ''));

let commitHash;
try {
  commitHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  commitHash = 'unknown';
}

export default defineConfig({
  define: {
    __COMMIT_HASH__: JSON.stringify(commitHash),
  },
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
  },
  lint: {
    ignorePatterns: ['dist/**'],
    env: { browser: true, es2026: true },
    categories: { correctness: 'error' },
    globals: { __COMMIT_HASH__: 'readonly' },
    rules: {
      'no-undef': 'error',
      // eslint:recommended rules that Oxlint does not enable by default
      'no-case-declarations': 'error',
      'no-empty': 'error',
      'no-fallthrough': 'error',
      'no-prototype-builtins': 'error',
      'no-redeclare': 'error',
      'no-regex-spaces': 'error',
      'preserve-caught-error': 'error',
      'no-useless-assignment': 'error',
      // Best practices (from airbnb-base)
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-new-wrappers': 'error',
      'no-return-assign': ['error', 'always'],
      'no-self-compare': 'error',
      'no-throw-literal': 'error',
      'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
      'no-useless-concat': 'error',
      'no-useless-return': 'error',
      'no-void': 'error',
      'no-loop-func': 'error',
      'no-multi-str': 'error',
      'no-new': 'error',
      'no-proto': 'error',
      'no-extend-native': 'error',
      'no-iterator': 'error',
      'no-labels': 'error',
      'no-lone-blocks': 'error',
      'no-caller': 'error',
      curly: ['error', 'multi-line'],
      'default-case': 'error',
      'default-case-last': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'grouped-accessor-pairs': 'error',
      'guard-for-in': 'error',
      'no-alert': 'warn',
      'no-constructor-return': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      radix: 'error',
      yoda: 'error',
      'prefer-promise-reject-errors': 'error',

      // Variables
      'no-shadow': 'error',
      'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],

      // Style (non-formatting, not handled by the formatter)
      'no-array-constructor': 'error',
      'no-bitwise': 'error',
      'no-continue': 'error',
      'no-lonely-if': 'error',
      'no-nested-ternary': 'error',
      'no-unneeded-ternary': ['error', { defaultAssignment: false }],
      'one-var': ['error', 'never'],
      'operator-assignment': ['error', 'always'],
      'prefer-object-spread': 'error',

      // ES6
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'any', ignoreReadBeforeAssign: true }],
      'prefer-arrow-callback': ['error', { allowNamedFunctions: false, allowUnboundThis: true }],
      'prefer-destructuring': [
        'error',
        { array: true, object: true },
        { enforceForRenamedProperties: false },
      ],
      'prefer-rest-params': 'error',
      'prefer-spread': 'error',
      'prefer-template': 'error',
      'no-useless-computed-key': 'error',
      'no-useless-constructor': 'error',
      'no-useless-rename': 'error',
      'no-duplicate-imports': 'error',
      'object-shorthand': ['error', 'always', { ignoreConstructors: false, avoidQuotes: true }],
      'symbol-description': 'error',
    },
    overrides: [{ files: ['vite.config.js', 'bin/**/*.js'], env: { node: true } }],
  },
  fmt: {
    ignorePatterns: ['dist/**'],
    trailingComma: 'es5',
    singleQuote: true,
    printWidth: 100,
  },
  staged: { '*': 'vp check --fix' },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        name: "Adi's slowgram",
        short_name: 'Slowgram',
        description: 'A photo every now and then. No stories, no reels, no likes either.',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#000000',
        icons: [
          {
            src: 'icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: new RegExp(`^${cdnOrigin}/${feedFile}$`),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'feed-cache',
              cacheableResponse: {
                statuses: [0, 200],
              },
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 1,
                maxAgeSeconds: 7 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: new RegExp(`^${cdnOrigin}/(?!${feedFile}$)`),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'photo-cache',
              cacheableResponse: {
                statuses: [0, 200],
              },
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
        ],
      },
    }),
  ],
});
