/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base da API (sem /api/v1). Vazia = mesma origem, via proxy do Vite em desenvolvimento. */
  readonly VITE_API_URL?: string;
  /** "false" esconde os atalhos das contas de demonstração na tela de login. */
  readonly VITE_SHOW_DEMO_ACCOUNTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
