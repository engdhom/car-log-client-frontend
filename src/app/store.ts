import { configureStore } from '@reduxjs/toolkit';
import { accountReducer } from '../features/account';
import { legalReducer } from '../features/legal';
import { locationsReducer } from '../features/locations';
import { vehiclesReducer } from '../features/vehicles';
import type { Services } from './services';

export const makeStore = (services: Services) =>
  configureStore({
    reducer: { account: accountReducer, locations: locationsReducer, legal: legalReducer, vehicles: vehiclesReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: services } }),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
