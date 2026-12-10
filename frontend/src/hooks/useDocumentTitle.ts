import { useEffect } from 'react';

/** Sets document.title to "<title> · SwiftPay", restoring the previous title on unmount. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · SwiftPay`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
