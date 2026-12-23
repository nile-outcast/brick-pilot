module.exports = {
  root: true,
  extends: '@react-native',
  plugins: ['@typescript-eslint'],
  rules: {
    // Массивы — только Array<T> (.kodarules, п. 2).
    '@typescript-eslint/array-type': ['error', { default: 'generic' }],
    // Фигурные скобки обязательны у всех блоков (if/else/for/while).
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
    // Между слоями и слайсами — алиас @/, внутри слайса — ./ (.kodarules, ИМПОРТЫ).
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
  overrides: [
    {
      files: ['**/*.ts', '**/*.tsx'],
      // Правилу consistent-type-imports нужна типовая информация.
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
      rules: {
        // Типы — только через `import type` отдельным выражением (.kodarules, п. 5).
        '@typescript-eslint/consistent-type-imports': [
          'error',
          { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
        ],
        // Пустые строки перед return/блоками/if и после них.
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
      },
    },
    {
      // Внутри слайса относительные импорты вверх по каталогу разрешены
      // (например, components → model), но выход за пределы слайса — только @/.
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
      // Тесты лежат рядом с модулем и импортируют его относительно.
      files: ['**/*.test.ts', '**/*.test.tsx', '**/__tests__/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': 'off',
      },
    },
  ],
}
