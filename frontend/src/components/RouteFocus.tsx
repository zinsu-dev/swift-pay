import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Moves focus to the page's main heading on route change so keyboard and
 * screen-reader users land at the top of the new page. Skips when something
 * else already took focus (e.g. a modal auto-focus).
 */
export function RouteFocus(): null {
  const { pathname } = useLocation();

  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    const main = document.querySelector('main');
    if (!main) return;
    const heading = main.querySelector('h1');
    if (heading instanceof HTMLElement) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      return;
    }
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
