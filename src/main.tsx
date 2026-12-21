import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import '@carlog/ui-package/style.css';
import './styles/global.css';
import { makeStore, type AppStore } from './app/store';
import { createFetchHttpClient } from './shared/http/fetchHttpClient';
import { createSessionHttpClient } from './shared/session/sessionHttpClient';
import { createMemoryTokenStore } from './shared/session/sessionTokens';
import { createHttpAccountRepository, refreshSession, sessionEnded, sessionRestored } from './features/account';
import { createHttpLegalRepository } from './features/legal';
import { createHttpLocationsRepository } from './features/locations';
import { createHttpVehiclesRepository } from './features/vehicles';
import { App } from './App';

// Composition root: concrete services are created here only.
// Empty base URL = same origin; Vite (dev) and nginx (Docker) forward /api to the Client API.
const http = createFetchHttpClient(import.meta.env.VITE_API_URL ?? '');
const tokenStore = createMemoryTokenStore();
let store: AppStore | undefined;
const sessionHttp = createSessionHttpClient({
  http,
  tokenStore,
  refresh: () => refreshSession(http),
  onSessionEnded: () => store?.dispatch(sessionEnded()),
});

const account = createHttpAccountRepository({ http, sessionHttp, tokenStore });
store = makeStore({
  account,
  locations: createHttpLocationsRepository(http),
  legal: createHttpLegalRepository(http),
  vehicles: createHttpVehiclesRepository(http, sessionHttp),
});
// The access token is in memory only (A4), so a page load first renews the session through the refresh cookie;
// the routes render once it is known whether the user is signed in.
store.dispatch(sessionRestored(await account.restoreSession()));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
