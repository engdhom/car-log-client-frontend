import { useEffect, useRef, useState } from 'react';

/**
 * After a submit with errors, focus the first field marked aria-invalid (DESIGN_SYSTEM §7.2 rule 7).
 * Call `focusFirstError()` where the errors are set; the focus moves once they have rendered.
 */
export function useFocusFirstError<Element extends HTMLElement = HTMLFormElement>() {
  const containerRef = useRef<Element>(null);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (request === 0) return;
    containerRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [request]);

  return { containerRef, focusFirstError: () => setRequest((count) => count + 1) };
}
