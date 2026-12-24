// ESLint 설정 (flat config): JS 기본 + TypeScript(타입 정보 사용) + React Hooks + Vite 빠른 새로고침
// 코드 모양(들여쓰기·줄바꿈)은 Prettier 담당, ESLint는 버그가 될 만한 것만 본다
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import prettier from 'eslint-config-prettier'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'public'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // 컴포넌트 파일에서 컴포넌트 말고 다른 것도 내보내면 빠른 새로고침이 전체 새로고침으로 바뀜
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // 쓰지 않는 변수는 오류, 단 _로 시작하면 일부러 비워둔 것으로 본다
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // 버튼 onClick에 async 함수를 바로 넘기는 패턴은 허용 (반환값을 쓰지 않음)
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      // == 대신 === 사용
      eqeqeq: ['error', 'smart'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // 설정 파일 (vite.config, eslint.config 등): Node 환경
    files: ['*.{js,ts}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  // 줄바꿈·따옴표 같은 모양은 Prettier가 맡는다: 겹치는 ESLint 규칙은 끈다 (항상 마지막에)
  prettier,
)
