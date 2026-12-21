import type { RootState } from '../../app/store';

export const selectIsSignedIn = (state: RootState) => state.account.isSignedIn;
export const selectHasSessionEnded = (state: RootState) => state.account.hasSessionEnded;
export const selectProfile = (state: RootState) => state.account.profile;
export const selectProfileStatus = (state: RootState) => state.account.profileStatus;
