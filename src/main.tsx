import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import '@carlog/ui-package/style.css';
import './styles/global.css';
import { makeStore, type AppStore } from './app/store';
import { createFetchHttpClient } from './shared/http/fetchHttpClient';
import { createSessionHttpClient } from './shared/session/sessionHttpClient';
import { createLocalStorageTokenStore } from './shared/session/sessionTokens';
import { createHttpAccountRepository, refreshSession, sessionEnded, sessionRestored } from './features/account';
import { createHttpLegalRepository } from './features/legal';
import { createHttpLocationsRepository } from './features/locations';
import { App } from './App';

// Composition root: concrete services are created here only.
// Empty base URL = same origin; Vite (dev) and nginx (Docker) forward /api to the Client API.
const http = createFetchHttpClient(import.meta.env.VITE_API_URL ?? '');
const tokenStore = createLocalStorageTokenStore();
let store: AppStore | undefined;
const sessionHttp = createSessionHttpClient({
  http,
  tokenStore,
  refresh: (refreshToken) => refreshSession(http, refreshToken),
  onSessionEnded: () => store?.dispatch(sessionEnded()),
});

const account = createHttpAccountRepository({ http, sessionHttp, tokenStore });
store = makeStore({
  account,
  locations: createHttpLocationsRepository(http),
  legal: createHttpLegalRepository(http),
});
store.dispatch(sessionRestored(account.hasSession()));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
