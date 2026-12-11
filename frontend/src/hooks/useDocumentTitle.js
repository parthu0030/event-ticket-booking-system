import { useEffect } from 'react';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Gather` : 'Gather — Event tickets';
  }, [title]);
}
