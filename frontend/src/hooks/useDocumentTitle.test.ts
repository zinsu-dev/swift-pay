import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useDocumentTitle } from './useDocumentTitle';

describe('useDocumentTitle', () => {
  it('sets and restores the document title', () => {
    document.title = 'Original';
    const { unmount } = renderHook(() => useDocumentTitle('Dashboard'));
    expect(document.title).toBe('Dashboard · SwiftPay');
    unmount();
    expect(document.title).toBe('Original');
  });

  it('updates the title when the input changes', () => {
    const { rerender } = renderHook(({ title }: { title: string }) => useDocumentTitle(title), {
      initialProps: { title: 'Home' },
    });
    expect(document.title).toBe('Home · SwiftPay');
    act(() => {
      rerender({ title: 'Settings' });
    });
    expect(document.title).toBe('Settings · SwiftPay');
  });
});
