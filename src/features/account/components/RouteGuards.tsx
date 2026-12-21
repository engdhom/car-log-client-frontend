import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { selectHasSessionEnded, selectIsSignedIn } from '../accountSelectors';

/** The account home page (FR-13). */
export const ACCOUNT_HOME = '/account';

export interface SignInPageState {
  /** Where to go after signing in (FR-3 criterion 3). */
  from?: string;
  email?: string;
  notice?: 'emailConfirmed' | 'emailAlreadyConfirmed' | 'passwordChanged' | 'sessionEnded';
}

/** Protected pages: a signed-out visitor goes to sign-in, and comes back after signing in. */
export function RequireSignedIn() {
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const hasSessionEnded = useAppSelector(selectHasSessionEnded);
  const location = useLocation();
  if (isSignedIn) return <Outlet />;
  const state: SignInPageState = {
    from: location.pathname + location.search,
    notice: hasSessionEnded ? 'sessionEnded' : undefined,
  };
  return <Navigate to="/login" replace state={state} />;
}

/** Sign-in, register and reset pages: a signed-in user goes to the account home. */
export function RequireSignedOut() {
  const isSignedIn = useAppSelector(selectIsSignedIn);
  return isSignedIn ? <Navigate to={ACCOUNT_HOME} replace /> : <Outlet />;
}

export function HomeRedirect() {
  const isSignedIn = useAppSelector(selectIsSignedIn);
  return <Navigate to={isSignedIn ? ACCOUNT_HOME : '/login'} replace />;
}
