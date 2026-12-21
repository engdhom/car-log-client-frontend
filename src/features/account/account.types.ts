import type { SessionTokens } from '../../shared/session/sessionTokens';

export type CodeDeliveryStatus = 'Sent' | 'SendFailed' | 'PreviousCodeStillValid' | 'HourlyLimitReached';

export type Gender = 'Male' | 'Female';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  hasAcceptedLegalDocuments: boolean;
}

export interface CodeDelivery {
  codeDeliveryStatus: CodeDeliveryStatus;
  /** When "Resend" becomes available. With HourlyLimitReached it covers the hourly limit. */
  resendAvailableInSeconds: number;
}

export interface RegisterResult extends CodeDelivery {
  email: string;
}

export interface ConfirmEmailInput {
  email: string;
  code: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface PasswordResetConfirmInput {
  email: string;
  code: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface NamedPlace {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface Profile {
  fullName: string;
  email: string;
  country: NamedPlace | null;
  region: NamedPlace | null;
  city: NamedPlace | null;
  /** E.164, e.g. +966551234567. */
  phoneNumber: string | null;
  gender: Gender | null;
  completedOptionalCount: number;
  /** 5, or 3 when the chosen country has no regions (D-36). */
  totalOptionalCount: number;
}

export interface ProfileUpdate {
  fullName: string;
  countryId: string | null;
  regionId: string | null;
  cityId: string | null;
  phoneNumber: string | null;
  gender: Gender | null;
}

export type { SessionTokens };
