import type {
  CodeDelivery, ConfirmEmailInput, PasswordResetConfirmInput, Profile, ProfileUpdate,
  RegisterInput, RegisterResult, SignInInput,
} from './account.types';

export interface AccountRepository {
  hasSession(): boolean;
  register(input: RegisterInput): Promise<RegisterResult>;
  confirmEmail(input: ConfirmEmailInput): Promise<void>;
  resendEmailConfirmation(email: string): Promise<CodeDelivery>;
  /** Saves the session tokens on success. */
  signIn(input: SignInInput): Promise<void>;
  /** Always clears the browser tokens, even when the server cannot be reached (FR-4, D-27). */
  signOut(): Promise<void>;
  getProfile(): Promise<Profile>;
  updateProfile(update: ProfileUpdate): Promise<Profile>;
  requestPasswordReset(email: string): Promise<void>;
  resendPasswordReset(email: string): Promise<CodeDelivery>;
  confirmPasswordReset(input: PasswordResetConfirmInput): Promise<void>;
}
