// Data passed between the auth pages in the router state. Passwords are never put here (D-33).
import type { CodeDelivery } from '../account.types';

export interface ConfirmEmailPageState extends CodeDelivery {
  email: string;
  /** Kept for «تغيير البريد», which returns to create account with the same name and email. */
  fullName?: string;
  arrivedFrom: 'register' | 'signIn';
}

export interface RegisterPageState {
  fullName?: string;
  email?: string;
}

export interface ResetPasswordPageState {
  email?: string;
}
