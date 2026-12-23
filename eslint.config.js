const reactNativeConfig = require('@react-native/eslint-config/flat')
const { importX } = require('eslint-plugin-import-x')
const {
  createTypeScriptImportResolver,
} = require('eslint-import-resolver-typescript')

module.exports = [
  {
    ignores: ['android/**', 'ios/**', 'coverage/**', '.bundle/**'],
  },
  ...reactNativeConfig,
  {
    rules: {
      // Require braces for all blocks (if/else/for/while).
      curly: ['error', 'all'],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSEnumDeclaration',
          message:
            'Нативные enum запрещены (erasableSyntaxOnly). Используй union или as const + union.',
        },
        {
          selector: 'TSUnionType > TSNullKeyword',
          message:
            'Используй Nullable<T> / Maybe<T> из typescript-extended-types вместо `| null`.',
        },
        {
          selector: 'TSUnionType > TSUndefinedKeyword',
          message:
            'Используй Optional<T> / Maybe<T> из typescript-extended-types вместо `| undefined`.',
        },
        {
          selector: 'BinaryExpression > Literal[value=null]',
          message:
            'Используй isNullish / isDefined из typescript-extended-types вместо сравнения с null.',
        },
        {
          selector: "BinaryExpression > Identifier[name='undefined']",
          message:
            'Используй isNullish / isDefined из typescript-extended-types вместо сравнения с undefined.',
        },
      ],
      // Imports between layers and slices use the @/ alias; relative paths are
      // allowed only inside a slice (see the nested-slice override below).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../**'],
              message:
                'Между слоями и слайсами используй алиас @/; относительные пути — только внутри слайса (./).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'import-x': importX,
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver()],
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      // Arrays only as Array<T> (.kodarules, item 2).
      '@typescript-eslint/array-type': ['error', { default: 'generic' }],
      // Types only via a separate `import type` (.kodarules, item 5).
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      // Blank lines before return/blocks/if and after them.
      'padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          prev: '*',
          next: [
            'return',
            'block-like',
            'throw',
            'if',
            'default',
            'case',
            'break',
            'class',
            'function',
          ],
        },
        {
          blankLine: 'always',
          prev: ['block-like', 'throw', 'if'],
          next: '*',
        },
      ],
      // Import order: builtin -> external -> internal (@/) -> parent -> sibling
      // -> index; alphabetized, with a blank line between groups.
      'import-x/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
            'unknown',
          ],
          alphabetize: { order: 'asc' },
          'newlines-between': 'always',
          pathGroups: [
            {
              pattern: '@/**',
              group: 'internal',
              position: 'before',
            },
          ],
        },
      ],
    },
  },
  {
    // Relative imports up the directory tree are allowed inside a slice
    // (e.g. components -> model), but leaving the slice is only via @/.
    files: ['src/features/*/*/*.{ts,tsx}', 'src/screens/*/*/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../**'],
              message: 'Выход за пределы слайса — только через алиас @/.',
            },
          ],
        },
      ],
    },
  },
  {
    // Tests may import the module under test relatively (./ or ../),
    // but leaving the slice/package is only via the @/ alias.
    files: ['**/*.test.ts', '**/*.test.tsx', '**/__tests__/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../**'],
              message: 'Выход за пределы слайса — только через алиас @/.',
            },
          ],
        },
      ],
    },
  },
]
