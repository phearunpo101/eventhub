import { useEffect } from 'react';

const APP_NAME = 'EventHub';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${APP_NAME}` : `${APP_NAME} — Discover & Host Events`;
    return () => {
      document.title = `${APP_NAME} — Discover & Host Events`;
    };
  }, [title]);
}
