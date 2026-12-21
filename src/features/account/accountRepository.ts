import type {
  CodeDelivery, ConfirmEmailInput, PasswordResetConfirmInput, Profile, ProfileUpdate,
  RegisterInput, RegisterResult, SignInInput,
} from './account.types';

export interface AccountRepository {
  /** After a page load: renews the session through the refresh cookie. True when signed in. */
  restoreSession(): Promise<boolean>;
  register(input: RegisterInput): Promise<RegisterResult>;
  confirmEmail(input: ConfirmEmailInput): Promise<void>;
  resendEmailConfirmation(email: string): Promise<CodeDelivery>;
  /** Saves the session tokens on success. */
  signIn(input: SignInInput): Promise<void>;
  /** Always clears the session in the browser, even when the server cannot be reached (FR-4, D-27). */
  signOut(): Promise<void>;
  getProfile(): Promise<Profile>;
  updateProfile(update: ProfileUpdate): Promise<Profile>;
  requestPasswordReset(email: string): Promise<void>;
  resendPasswordReset(email: string): Promise<CodeDelivery>;
  confirmPasswordReset(input: PasswordResetConfirmInput): Promise<void>;
}
