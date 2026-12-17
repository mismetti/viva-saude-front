import { useEffect } from 'react';
import { APP_CONFIG } from '@/config/app';

/** Atualiza o título da aba — importante para leitores de tela ao trocar de rota. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_CONFIG.name}` : APP_CONFIG.name;
  }, [title]);
}
