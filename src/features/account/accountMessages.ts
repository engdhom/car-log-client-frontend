// Arabic wording from design/screens/account/ACCOUNT_SCREENS.md §3.2. The server never sends UI text (D-16).
import type { ApiProblem } from '../../shared/http/apiProblem';
import { numberExtra } from '../../shared/http/apiProblem';
import { attemptsText, minutesText, secondsText } from '../../shared/utils/arabicCount';

export const GENERAL_ERROR = 'حدث خطأ، حاول مرة أخرى';
export const TOO_MANY_REQUESTS = 'طلبات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى';

export interface Notice {
  tone: 'warning' | 'danger';
  text: string;
}

/**
 * The banner shown where the general error goes (ACCOUNT_SCREENS §1.3): the server's general request limit
 * (TooManyRequests) is a warning with its own text; anything else is the general error.
 */
export const generalNotice = (problem: ApiProblem | null | undefined): Notice =>
  (problem?.code === 'TooManyRequests' ? { tone: 'warning', text: TOO_MANY_REQUESTS } : { tone: 'danger', text: GENERAL_ERROR });

/** Fields keep every value, passwords included, after the general request limit. */
export const keepsPasswords = (problem: ApiProblem | null | undefined) => problem?.code === 'TooManyRequests';
export const PASSWORD_HINT = 'من 8 إلى 128 حرفًا، فيها حرف ورقم';

const RULE_MESSAGES: Record<string, string> = {
  FullNameRequired: 'أدخل اسمك الكامل',
  FullNameLength: 'الاسم من 2 إلى 100 حرف',
  FullNameLetters: 'الاسم يقبل الحروف العربية والإنجليزية فقط',
  EmailRequired: 'أدخل بريدك الإلكتروني',
  EmailFormat: 'صيغة البريد الإلكتروني غير صحيحة',
  PasswordRequired: 'أدخل كلمة المرور',
  SignInPasswordRequired: 'أدخل كلمة المرور',
  PasswordLength: 'كلمة المرور من 8 إلى 128 حرفًا',
  PasswordForbiddenCharacter: 'كلمة المرور فيها حرف مخفي غير مسموح. أعد كتابتها',
  PasswordLetterAndDigit: 'كلمة المرور يجب أن تحتوي على حرف ورقم',
  PasswordEqualsEmail: 'لا تستخدم بريدك الإلكتروني كلمةً للمرور',
  PasswordsDoNotMatch: 'كلمتا المرور غير متطابقتين',
  LegalDocumentsNotAccepted: 'يجب الموافقة على الشروط والأحكام وسياسة الخصوصية',
  CodeRequired: 'أدخل الرمز المكوّن من 8 أرقام',
  CodeFormat: 'أدخل الرمز المكوّن من 8 أرقام',
  PhoneNumberInvalid: 'رقم الجوال غير صحيح',
};

export const ruleMessage = (rule: string | null | undefined) => (rule ? RULE_MESSAGES[rule] ?? GENERAL_ERROR : undefined);

/** First server rule message for a field (ValidationFailed). */
export const fieldMessage = (problem: ApiProblem | null, field: string) => ruleMessage(problem?.fieldErrors[field]?.[0]);

export const codeIncorrectMessage = (problem: ApiProblem) =>
  `الرمز غير صحيح. المحاولات المتبقية: ${attemptsText(numberExtra(problem, 'attemptsLeft'))}`;

export const CODE_ATTEMPTS_EXCEEDED = 'محاولات كثيرة. اطلب رمزًا جديدًا';
export const CODE_EXPIRED = 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا';

export const resendCooldownMessage = (seconds: number) => `يمكنك طلب رمز جديد بعد ${secondsText(seconds)}`;
export const hourlyLimitMessage = (minutes: number) => `طلبت رموزًا كثيرة. حاول بعد ${minutesText(minutes)}`;
export const signInLockedMessage = (minutes: number) => `محاولات كثيرة. حاول بعد ${minutesText(minutes)}`;

export const minutesFromSeconds = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

export const CODE_SEND_FAILED = 'تعذّر إرسال الرمز الآن. اضغط «أعد الإرسال» بعد قليل';
export const CONFIRM_FIRST = 'أكّد بريدك أولًا. أرسلنا رمزًا إلى بريدك';
export const confirmFirstHourlyLimit = (minutes: number) => `أكّد بريدك أولًا. ${hourlyLimitMessage(minutes)}`;

export const INVALID_CREDENTIALS = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
export const EMAIL_ALREADY_CONFIRMED = 'بريدك مؤكَّد مسبقًا. سجّل الدخول';
export const EMAIL_CONFIRMED = 'تم تأكيد بريدك. سجّل الدخول الآن';
export const PASSWORD_CHANGED = 'تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة';
export const SESSION_ENDED = 'انتهت جلستك. سجّل الدخول مرة أخرى';
export const RESET_CODE_SENT = 'إذا كان البريد مسجّلًا فقد أرسلنا إليه رمزًا';
export const DETAILS_SAVED = 'تم حفظ بياناتك';
export const REGION_NOT_IN_COUNTRY = 'المنطقة المختارة لا تتبع الدولة';
export const CITY_NOT_IN_REGION = 'المدينة المختارة لا تتبع المنطقة';
export const INVALID_VALUE = 'قيمة غير صالحة';
