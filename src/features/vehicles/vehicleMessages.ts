// Arabic wording from design/screens/vehicles/VEHICLE_SCREENS.md §3. The server never sends UI text.
import type { ApiProblem } from '../../shared/http/apiProblem';
import { GENERAL_ERROR } from '../../shared/http/problemNotice';

const RULE_MESSAGES: Record<string, string> = {
  MakeRequired: 'اختر الصانع',
  MakeOtherNameLength: 'أدخل اسم الصانع',
  ModelRequired: 'اختر الطراز',
  ModelOtherNameLength: 'أدخل الطراز',
  ModelYearRange: 'اختر سنة الصنع',
  PlateLettersRequired: 'أدخل حروف اللوحة',
  PlateLettersInvalid: 'حروف اللوحة من 1 إلى 3 من الحروف المستخدمة في اللوحات السعودية',
  PlateDigitsRequired: 'أدخل أرقام اللوحة',
  PlateDigitsInvalid: 'أرقام اللوحة من 1 إلى 4 أرقام',
  PlateDigitsAllZeros: 'أرقام اللوحة لا تكون أصفارًا فقط',
  ColorOtherNameLength: 'أدخل اللون',
  NicknameLength: 'الاسم المختصر 30 حرفًا على الأكثر',
  VinLength: 'رقم الهيكل 17 حرفًا ورقمًا',
  VinForbiddenLetters: 'رقم الهيكل لا يحتوي على I أو O أو Q',
  OdometerRange: 'العداد من 0 إلى 2,000,000 كم',
  FuelGradeNotAllowed: 'نوع الوقود للمركبات التي تعمل بالبنزين أو الهايبرد فقط',
  // Server answers shown under the plate.
  PlateAlreadyYours: 'لديك مركبة بهذه اللوحة',
  PlateRegisteredElsewhere: 'هذه اللوحة مسجَّلة في حساب آخر. إذا اشتريت هذه المركبة فاطلب من مالكها السابق أن يعلّمها «تم بيعها» في CarLog',
};

export const ruleMessage = (rule: string | null | undefined) => (rule ? RULE_MESSAGES[rule] ?? GENERAL_ERROR : undefined);

/** The server's message for a field (first failing rule only). Plate rules may come under `plate` or `plate.letters`. */
export function fieldMessage(problem: ApiProblem | null, field: string): string | undefined {
  if (problem?.code !== 'ValidationFailed') return undefined;
  const entry = Object.entries(problem.fieldErrors)
    .find(([name]) => name.toLowerCase() === field.toLowerCase() || name.toLowerCase().startsWith(`${field.toLowerCase()}.`));
  return entry ? ruleMessage(entry[1][0]) : undefined;
}

export const INVALID_VALUE = 'قيمة غير صالحة';
export const VEHICLE_NOT_FOUND = 'لم نجد هذه المركبة';
export const VEHICLE_SOLD = 'لا يمكن تعديل مركبة مبيعة';
export const VEHICLE_ADDED = 'تمت إضافة المركبة';
export const VEHICLE_UPDATED = 'تم تحديث المركبة';
export const VEHICLE_DELETED = 'تم حذف المركبة';
export const PLATE_HELP = 'اكتب الحروف بالعربية أو الإنجليزية';
export const NOT_SPECIFIED = 'غير محدد';
