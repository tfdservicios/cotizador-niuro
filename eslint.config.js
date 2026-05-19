/* ESLint flat config v9+. Mínima: solo bloquea errores reales, no opina sobre estilo
 * (Prettier maneja formato). Filosofía: agarrar bugs sin pelearse con el código existente.
 *
 * Para correr: `npm run lint` (todo) o `npm run lint:fix` (auto-fix lo que se pueda).
 * Pre-commit hook (husky) corre lint-staged solo en archivos modificados.
 */
import js from '@eslint/js';
import globals from 'globals';
import prettierConfig from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  prettierConfig, // desactiva reglas que chocan con Prettier
  {
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        // Globals propios del proyecto (window.NiuroX namespace)
        React: 'readonly',
        ReactDOM: 'readonly',
        NiuroAPI: 'readonly',
        NiuroFX: 'readonly',
        NiuroShortcuts: 'readonly',
        NiuroSavedViews: 'readonly',
        NiuroTemplates: 'readonly',
        NiuroUI: 'readonly',
        NiuroBuilder: 'readonly',
        NiuroDashboard: 'readonly',
        NiuroAnalytics: 'readonly',
        NiuroTeam: 'readonly',
        NiuroSettings: 'readonly',
        NiuroModeSelector: 'readonly',
        NiuroCommandPalette: 'readonly',
        NiuroActivityFeed: 'readonly',
        NiuroLog: 'readonly',
        NIURO_PROPOSALS: 'readonly',
        NIURO_PROPOSAL_CSS: 'readonly',
        STATUS_LABELS: 'readonly',
        MODE_LABELS: 'readonly',
        PENDING_HTML: 'readonly',
        DOMPurify: 'readonly',
        Sentry: 'readonly',
      },
    },
    rules: {
      // No queremos romper código existente. Solo lo crítico:
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-constant-condition': ['error', { checkLoops: false }],
      'no-case-declarations': 'off',
      // React/ReactDOM están como globals; los .jsx hacen `const { useState } = React`
      // lo que ESLint ve como redeclaración. Off porque viene de CDN, no de import.
      'no-redeclare': 'off',
      // Regex con escapes "innecesarios" pero deliberados (legibilidad o portabilidad).
      // No vale la pena pelear con el código existente; F3 con TS revisará a fondo.
      'no-useless-escape': 'off',
      // En este codebase el JSX se transpila in-browser; no usar fast-refresh ni hooks lint hasta F3.
    },
  },
  {
    // JSX files: ESLint sin parser de JSX no detecta uso en elementos <Foo />,
    // así que apaga unused-vars (los componentes "no usados" sí lo están en JSX).
    files: ['**/*.jsx'],
    rules: {
      'no-unused-vars': 'off',
    },
  },
  {
    // Archivos generados / vendored
    ignores: ['node_modules/**', '.vercel/**', 'js/proposal-css.js', 'js/templates.js', '*.min.js'],
  },
];
