// Test helper: renders one page with a real store, fake services and a memory router.
// Every other route shows «route:<path>» and its state, so a test can read where the page navigated.
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { Services } from '../app/services';
import { makeStore } from '../app/store';

// Vitest runs without globals, so Testing Library cannot unmount by itself between tests.
afterEach(cleanup);

// Test-only file, never hot-reloaded, so mixing this route with helper exports is fine.
// oxlint-disable-next-line react/only-export-components
function OtherRoute() {
  const location = useLocation();
  return <p data-testid="other-route">{`route:${location.pathname} state:${JSON.stringify(location.state ?? null)}`}</p>;
}

/** Every repository method is a vi.fn() that never resolves unless the test says otherwise. */
export function fakeServices(): { [Name in keyof Services]: { [Method in keyof Services[Name]]: ReturnType<typeof vi.fn> } } {
  const never = () => vi.fn(() => new Promise(() => {}));
  const account = {
    restoreSession: never(), register: never(), confirmEmail: never(), resendEmailConfirmation: never(), signIn: never(),
    signOut: never(), getProfile: never(), updateProfile: never(), requestPasswordReset: never(), resendPasswordReset: never(),
    confirmPasswordReset: never(),
  };
  const lazyFakes = () => new Proxy({}, { get: (target: Record<string, unknown>, name: string) => (target[name] ??= never()) });
  return { account, locations: lazyFakes(), legal: lazyFakes(), vehicles: lazyFakes() } as never;
}

export function renderPage(page: ReactElement, { path, state, services = fakeServices() }: { path: string; state?: unknown; services?: ReturnType<typeof fakeServices> }) {
  const store = makeStore(services as unknown as Services);
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: path, state }]}>
        <Routes>
          <Route path={path} element={page} />
          <Route path="*" element={<OtherRoute />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { ...view, services, store };
}
