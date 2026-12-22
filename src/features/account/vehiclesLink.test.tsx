// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import type { Services } from '../../app/services';
import { makeStore } from '../../app/store';
import { fakeServices } from '../../test/renderPage';
import { RequireSignedIn } from './components/RouteGuards';
import { TopBar } from './components/TopBar';
import { HomePage } from './pages/HomePage';
import { sessionRestored } from './accountSlice';
import { VEHICLES_PATH } from './vehiclesLink';

afterEach(cleanup);

function CurrentRoute() {
  const location = useLocation();
  return <p data-testid="current-route">{`route:${location.pathname}`}</p>;
}

/** Renders the top bar over the guarded account home, as the router does (FR-9, FR-13). */
function renderAccount({ isSignedIn, path = '/account' }: { isSignedIn: boolean; path?: string }) {
  const store = makeStore(fakeServices() as unknown as Services);
  store.dispatch(sessionRestored(isSignedIn));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <TopBar />
        <Routes>
          <Route element={<RequireSignedIn />}>
            <Route path="/account" element={<HomePage />} />
          </Route>
          <Route path="*" element={<CurrentRoute />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { user: userEvent.setup() };
}

describe('«مركباتي» (FR-9)', () => {
  it('leads to the vehicles list', () => {
    expect(VEHICLES_PATH).toBe('/vehicles');
  });

  it('the home page button opens /vehicles', async () => {
    const { user } = renderAccount({ isSignedIn: true });
    await user.click(screen.getByRole('button', { name: 'مركباتي' }));

    expect(screen.getByTestId('current-route').textContent).toBe('route:/vehicles');
  });

  it('the account menu item opens /vehicles', async () => {
    const { user } = renderAccount({ isSignedIn: true });
    await user.click(screen.getByRole('button', { name: 'قائمة الحساب' }));
    await user.click(screen.getByRole('menuitem', { name: 'مركباتي' }));

    expect(screen.getByTestId('current-route').textContent).toBe('route:/vehicles');
  });

  it('is not shown to a signed-out visitor, who goes to sign-in instead', () => {
    renderAccount({ isSignedIn: false });

    expect(screen.queryByText('مركباتي')).toBeNull();
    expect(screen.queryByRole('button', { name: 'قائمة الحساب' })).toBeNull();
    expect(screen.getByRole('button', { name: 'تسجيل الدخول' })).toBeTruthy();
    expect(screen.getByTestId('current-route').textContent).toBe('route:/login');
  });

  it('is not shown to a signed-out visitor on a public page', () => {
    renderAccount({ isSignedIn: false, path: '/terms' });

    expect(screen.queryByText('مركباتي')).toBeNull();
    expect(screen.getByTestId('current-route').textContent).toBe('route:/terms');
  });
});
