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
  // Not in VEHICLE_SCREENS; the account screens' wording for an incomplete code.
  TransferCodeFormat: 'أدخل الرمز المكوّن من 8 أرقام',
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
/** Add only, under the plate (D-78). */
export const PLATE_BUYER_HINT = 'اشتريت مركبة علّمها بائعها مبيعة في CarLog؟ اكتب لوحتها واضغط «إضافة»';
export const NOT_SPECIFIED = 'غير محدد';

// FR-14: selling and transferring (VEHICLE_SCREENS §2.7 to §2.9, §3.2).
export const VEHICLE_TRANSFERRED = 'تمت إضافة المركبة ببياناتها الكاملة';
export const SALE_CANCELLED_BY_READD = 'أُلغي البيع، وعادت المركبة إليك';
export const SALE_CANCELLED = 'تم إلغاء البيع';
export const markSoldTitle = (name: string) => `تعليم ${name} «مبيعة»؟`;
export const MARK_SOLD_BODY = 'لن تستطيع تعديلها بعد ذلك. ستحصل على رمز نقل تعطيه للمشتري، ولا يأخذ المركبة ببياناتها الكاملة إلا من يملك هذا الرمز.';
export const cancelSaleTitle = (name: string) => `إلغاء بيع ${name}؟`;
export const CANCEL_SALE_BODY = 'يتوقف رمز النقل، وترجع المركبة عادية في حسابك وتستطيع تعديلها.';
export const NEW_CODE_TITLE = 'إنشاء رمز جديد؟';
export const NEW_CODE_BODY = 'يتوقف الرمز الحالي فورًا، ويظهر لك رمز جديد مرة واحدة لتعطيه للمشتري. الجديد صالح 30 يومًا من الآن.';
export const codeDialogTitle = (name: string) => `رمز النقل لـ${name}`;
export const codeDialogBody = (date: string) => `أعطه للمشتري ليضيف المركبة بسجلها. صالح حتى ${date}.`;
export const CODE_HINT = 'أعطِ هذا الرمز للمشتري فقط. من يملكه يستطيع أخذ المركبة وبياناتها.';
export const CODE_SHOWN_ONCE = 'احفظه الآن، فلن يُعرض مرة أخرى.';
export const CODE_NOT_SHOWN_AGAIN = 'لا يُعرض الرمز مرة أخرى. إن أضعته اطلب رمزًا جديدًا.';
export const validUntil = (date: string) => `صالح حتى ${date}`;
export const soldOn = (date: string) => `بِعت هذه المركبة في ${date}`;
export const SOLD_VIEW_ONLY = 'تظهر لك للعرض فقط حتى يضيفها المشتري برمز النقل.';
export const TAKEN_BY_NEW_OWNER = 'انتقلت المركبة إلى مالك جديد';
export const takenViewOnly = (date: string) => `تظهر لك كما كانت يوم بيعها في ${date}، للعرض فقط.`;
export const SALE_EXPIRED = 'انتهت صلاحية رمز النقل ولم يأخذ أحد المركبة، فعادت إلى مركباتك. علّمها مبيعة من جديد إن كنت بعتها.';
export const TRANSFER_STEP_TITLE = 'أدخل رمز النقل';
export const TRANSFER_STEP_BODY = 'علّم المالك السابق هذه المركبة مبيعة. أدخل رمز النقل الذي أعطاك إياه لإضافتها ببياناتها الكاملة.';
export const transferCodeIncorrect = (attemptsLeft: number) => `رمز النقل غير صحيح. المحاولات المتبقية: ${attemptsLeft}`;
export const transferCodeLocked = (minutes: number) => `محاولات كثيرة. حاول بعد ${minutes} دقيقة`;
