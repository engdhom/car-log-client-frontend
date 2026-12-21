import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Services } from '../../app/services';
import { toApiProblem, type ApiProblem } from '../../shared/http/apiProblem';
import type {
  CodeDelivery, ConfirmEmailInput, PasswordResetConfirmInput, Profile, ProfileUpdate,
  RegisterInput, RegisterResult, SignInInput,
} from './account.types';

interface AccountState {
  isSignedIn: boolean;
  /** True when the session ended by itself (not by "Sign out"), so sign-in shows «انتهت جلستك». */
  hasSessionEnded: boolean;
  profile: Profile | null;
  profileStatus: 'idle' | 'loading' | 'failed';
}

const initialState: AccountState = { isSignedIn: false, hasSessionEnded: false, profile: null, profileStatus: 'idle' };

interface ThunkConfig {
  extra: Services;
  rejectValue: ApiProblem;
}

/** Every account thunk rejects with a serialisable ApiProblem. */
function accountThunk<Result, Input>(type: string, run: (input: Input, services: Services) => Promise<Result>) {
  return createAsyncThunk<Result, Input, ThunkConfig>(type, async (input, { extra, rejectWithValue }) => {
    try {
      return await run(input, extra);
    } catch (error) {
      return rejectWithValue(toApiProblem(error));
    }
  });
}

export const register = accountThunk<RegisterResult, RegisterInput>('account/register', (input, services) => services.account.register(input));
export const confirmEmail = accountThunk<void, ConfirmEmailInput>('account/confirmEmail', (input, services) => services.account.confirmEmail(input));
export const resendEmailConfirmation = accountThunk<CodeDelivery, string>('account/resendEmailConfirmation', (email, services) => services.account.resendEmailConfirmation(email));
export const signIn = accountThunk<void, SignInInput>('account/signIn', (input, services) => services.account.signIn(input));
export const signOut = accountThunk<void, void>('account/signOut', (_input, services) => services.account.signOut());
/** Several parts of a page ask for the profile at once (menu, page); one request serves them all. */
export const loadProfile = createAsyncThunk<Profile, void, ThunkConfig & { state: { account: AccountState } }>(
  'account/loadProfile',
  async (_input, { extra, rejectWithValue }) => {
    try {
      return await extra.account.getProfile();
    } catch (error) {
      return rejectWithValue(toApiProblem(error));
    }
  },
  { condition: (_input, { getState }) => getState().account.profileStatus !== 'loading' },
);
export const updateProfile = accountThunk<Profile, ProfileUpdate>('account/updateProfile', (update, services) => services.account.updateProfile(update));
export const requestPasswordReset = accountThunk<void, string>('account/requestPasswordReset', (email, services) => services.account.requestPasswordReset(email));
export const resendPasswordReset = accountThunk<CodeDelivery, string>('account/resendPasswordReset', (email, services) => services.account.resendPasswordReset(email));
export const confirmPasswordReset = accountThunk<void, PasswordResetConfirmInput>('account/confirmPasswordReset', (input, services) => services.account.confirmPasswordReset(input));

const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {
    sessionRestored(state, action: { payload: boolean }) {
      state.isSignedIn = action.payload;
    },
    /** The session could not be renewed (refresh token expired or revoked). */
    sessionEnded(state) {
      if (!state.isSignedIn) return;
      state.isSignedIn = false;
      state.hasSessionEnded = true;
      state.profile = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signIn.fulfilled, (state) => {
        state.isSignedIn = true;
        state.hasSessionEnded = false;
      })
      .addCase(signOut.fulfilled, (state) => {
        state.isSignedIn = false;
        state.hasSessionEnded = false;
        state.profile = null;
      })
      .addCase(loadProfile.pending, (state) => {
        state.profileStatus = 'loading';
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.profileStatus = 'idle';
        state.profile = action.payload;
      })
      .addCase(loadProfile.rejected, (state) => {
        state.profileStatus = 'failed';
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.profile = action.payload;
      });
  },
});

export const { sessionRestored, sessionEnded } = accountSlice.actions;
export const accountReducer = accountSlice.reducer;
