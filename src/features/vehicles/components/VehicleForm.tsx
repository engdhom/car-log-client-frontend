import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import {
  Banner, Button, Card, Dialog, Dropdown, NumberField, OptionCards, PlateInput, TextField,
  type DropdownOption,
} from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { generalNotice, type Notice } from '../../../shared/http/problemNotice';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';
import { useLeaveGuard } from '../../../shared/forms/useLeaveGuard';
import { selectIsSignedIn } from '../../account';
import { loadMakes, loadModels } from '../vehiclesSlice';
import { selectMakes, selectModels } from '../vehiclesSelectors';
import type { EngineType, FuelGrade, VehicleColor, VehicleInput } from '../vehicles.types';
import type { VehicleFormValues } from '../vehicleFormValues';
import {
  COLORS, COLOR_LABELS, ENGINE_LABELS, FUEL_LABELS, formatOdometer, hasFuelGrade, modelYears,
} from '../vehicleDisplay';
import {
  INVALID_VALUE, PLATE_BUYER_HINT, PLATE_HELP, VEHICLE_NOT_FOUND, VEHICLE_SOLD, fieldMessage, ruleMessage,
} from '../vehicleMessages';
import {
  cleanPlate, cleanText, cleanVin, nicknameRule, odometerRule, otherNameRule, plateRule, vinRule,
} from '../vehicleValidation';
import styles from './VehicleForm.module.css';


type FieldName = 'make' | 'model' | 'modelYear' | 'plate' | 'colorOtherName' | 'nickname' | 'vin' | 'odometerKm' | 'fuelGrade';
type FieldRules = Partial<Record<FieldName, string | null>>;

/**
 * The values each message is about, so DESIGN_SYSTEM §7.2 can tell which field changed:
 * e.g. the make message answers the chosen make, «أخرى» and the typed name together.
 */
const fieldValuesOf = (values: VehicleFormValues): Record<FieldName, unknown> => ({
  make: `${values.makeId}|${values.isMakeOther}|${values.makeOtherName}`,
  model: `${values.modelId}|${values.isModelOther}|${values.modelOtherName}`,
  modelYear: values.modelYear,
  plate: values.plate,
  colorOtherName: `${values.color}|${values.colorOtherName}`,
  nickname: values.nickname,
  vin: values.vin,
  odometerKm: values.odometerKm,
  fuelGrade: `${values.engineType}|${values.fuelGrade}`,
});

/**
 * The answer of a save: where to go on success (the page shows its toast first), the server's problem,
 * or `stay` when the user stopped in a later step (the transfer code) and nothing was saved.
 */
export type SaveResult = { goTo: string } | { problem: ApiProblem } | { stay: true };
export type SaveVehicle = (input: VehicleInput) => Promise<SaveResult>;

interface VehicleFormProps {
  initialValues: VehicleFormValues;
  save: SaveVehicle;
  onCancel: () => void;
  /** Edit only: «حفظ» stays disabled until something changes (FR-11). */
  requiresChange?: boolean;
  /** Edit only: a lower reading asks first (D-54). */
  savedOdometerKm?: number | null;
  /**
   * Add only (D-78): a buyer types the plate alone, so the form is sent with empty required fields and the server
   * answers from the plate first. Their errors show only when the answer is not the transfer code step.
   */
  sendsPlateFirst?: boolean;
}

const OTHER = '__other__';
const ODOMETER_FIELD_ID = 'vehicle-odometer';

const toOptions = (references: Array<{ id: string; nameAr: string; nameEn: string }> | null | undefined): DropdownOption[] =>
  (references ?? []).map((reference) => ({ value: reference.id, label: reference.nameAr, searchKeys: [reference.nameEn] }));

/** «أخرى» shows as the chosen value while its text field is open. */
const withOther = (options: DropdownOption[], isOther: boolean) =>
  (isOther ? [...options, { value: OTHER, label: 'أخرى' }] : options);

function toInput(values: VehicleFormValues): VehicleInput {
  return {
    makeId: values.isMakeOther ? null : values.makeId,
    makeOtherName: values.isMakeOther ? values.makeOtherName.trim() : null,
    modelId: values.isMakeOther || values.isModelOther ? null : values.modelId,
    modelOtherName: values.isMakeOther || values.isModelOther ? values.modelOtherName.trim() : null,
    modelYear: values.modelYear ?? 0,
    plate: cleanPlate(values.plate),
    color: values.color,
    colorOtherName: values.color === 'Other' ? values.colorOtherName.trim() : null,
    nickname: cleanText(values.nickname),
    vin: cleanVin(values.vin) || null,
    odometerKm: values.odometerKm,
    engineType: values.engineType,
    fuelGrade: hasFuelGrade(values.engineType) ? values.fuelGrade : null,
  };
}

/** A required field left empty, which the add form may send as it is (D-78). Typed values are still checked. */
function isEmptyRequired(field: FieldName, values: VehicleFormValues): boolean {
  const freeModel = values.isMakeOther || values.isModelOther;
  switch (field) {
    case 'make': return values.isMakeOther ? !values.makeOtherName.trim() : !values.makeId;
    case 'model': return freeModel ? !values.modelOtherName.trim() : !values.modelId;
    case 'modelYear': return !values.modelYear;
    case 'plate': return !values.plate.letters && !values.plate.digits;
    default: return false;
  }
}

function checkFields(values: VehicleFormValues): FieldRules {
  const freeModel = values.isMakeOther || values.isModelOther;
  return {
    make: values.isMakeOther ? otherNameRule(values.makeOtherName, 2, 50, 'MakeOtherNameLength') : values.makeId ? null : 'MakeRequired',
    model: freeModel ? otherNameRule(values.modelOtherName, 1, 50, 'ModelOtherNameLength') : values.modelId ? null : 'ModelRequired',
    modelYear: values.modelYear ? null : 'ModelYearRange',
    plate: plateRule(values.plate),
    colorOtherName: values.color === 'Other' ? otherNameRule(values.colorOtherName, 2, 30, 'ColorOtherNameLength') : null,
    nickname: nicknameRule(values.nickname),
    vin: vinRule(values.vin),
    odometerKm: odometerRule(values.odometerKm),
  };
}

/**
 * Server answers that are not a field message: a banner above the actions (VEHICLE_SCREENS §2.3).
 * A banner about a field goes once that field changes (DESIGN_SYSTEM §7.2).
 */
function bannerFor(problem: ApiProblem | null, changedSinceSubmit: (field: FieldName) => boolean): { notice: Notice; isNotFound?: boolean } | null {
  if (!problem || problem.code === 'SessionExpired') return null;
  if (problem.code === 'ValidationFailed') {
    return problem.fieldErrors.fuelGrade && !changedSinceSubmit('fuelGrade')
      ? { notice: { tone: 'danger', text: ruleMessage('FuelGradeNotAllowed')! } }
      : null;
  }
  if (problem.code === 'PlateAlreadyYours' || problem.code === 'PlateRegisteredElsewhere') return null;
  if (problem.code === 'InvalidReference') {
    return changedSinceSubmit('make') || changedSinceSubmit('model') ? null : { notice: { tone: 'danger', text: INVALID_VALUE } };
  }
  if (problem.code === 'VehicleSold') return { notice: { tone: 'danger', text: VEHICLE_SOLD } };
  if (problem.code === 'VehicleNotFound') return { notice: { tone: 'danger', text: `${VEHICLE_NOT_FOUND}.` }, isNotFound: true };
  return { notice: generalNotice(problem) };
}

/** The add and edit form of FR-8 and FR-11 (VEHICLE_SCREENS §2.3, §2.5). */
export function VehicleForm({
  initialValues, save, onCancel, requiresChange = false, savedOdometerKm = null, sendsPlateFirst = false,
}: VehicleFormProps) {
  const dispatch = useAppDispatch();
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const makes = useAppSelector(selectMakes);
  const [values, setValues] = useState(initialValues);
  const models = useAppSelector(selectModels(values.isMakeOther ? null : values.makeId));
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAskingOdometer, setIsAskingOdometer] = useState(false);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const shouldFocusOdometer = useRef(false);
  const years = useMemo(() => modelYears().map((year) => ({ value: String(year), label: String(year) })), []);

  useEffect(() => { if (!makes) void dispatch(loadMakes()); }, [dispatch, makes]);
  useEffect(() => {
    if (values.makeId && !values.isMakeOther && !models) void dispatch(loadModels(values.makeId));
  }, [dispatch, values.makeId, values.isMakeOther, models]);

  // After «راجع القراءة»: the dialog returns focus to «حفظ» when it closes, so move it once it has.
  useEffect(() => {
    if (isAskingOdometer || !shouldFocusOdometer.current) return;
    shouldFocusOdometer.current = false;
    document.getElementById(ODOMETER_FIELD_ID)?.focus();
  }, [isAskingOdometer]);

  const { containerRef, focusFirstError } = useFocusFirstError();
  const { ruleOf, changedSinceSubmit, submit, handleBlur } = useFieldErrors(fieldValuesOf(values), () => checkFields(values));

  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues);
  const { leaveDialog, leaveWithoutAsking } = useLeaveGuard(isDirty, isSignedIn);

  const update = (change: Partial<VehicleFormValues>) => setValues((current) => ({ ...current, ...change }));
  // A server error about a field goes once the field changes, and comes back only from the next submit.
  const serverError = (field: FieldName, serverField: string = field) =>
    (changedSinceSubmit(field) ? undefined : fieldMessage(problem, serverField));
  const errorFor = (field: FieldName, serverField: string = field) => ruleMessage(ruleOf(field)) ?? serverError(field, serverField);

  const isPlateTaken = problem?.code === 'PlateAlreadyYours' || problem?.code === 'PlateRegisteredElsewhere';
  const plateError = ruleMessage(ruleOf('plate'))
    ?? (isPlateTaken && !changedSinceSubmit('plate') ? ruleMessage(problem.code) : serverError('plate'));
  const makeError = errorFor('make', values.isMakeOther ? 'makeOtherName' : 'makeId');
  const modelError = errorFor('model', values.isMakeOther || values.isModelOther ? 'modelOtherName' : 'modelId');
  const banner = bannerFor(problem, changedSinceSubmit);

  async function send() {
    setIsSaving(true);
    const result = await save(toInput(values));
    setIsSaving(false);
    // Values stay in the form on failure (FR-8).
    if ('problem' in result) {
      // Not the transfer code step: the empty required fields show their errors as usual (D-78).
      if (sendsPlateFirst) submit();
      setProblem(result.problem);
      focusFirstError();
    } else if ('goTo' in result) leaveWithoutAsking(result.goTo);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (submit(sendsPlateFirst ? (field) => !isEmptyRequired(field, values) : undefined)) {
      focusFirstError();
      return;
    }
    if (savedOdometerKm !== null && values.odometerKm !== null && values.odometerKm < savedOdometerKm) {
      setIsAskingOdometer(true);
      return;
    }
    await send();
  }

  function reviewReading() {
    shouldFocusOdometer.current = true;
    setIsAskingOdometer(false);
  }

  const makeOptions = withOther(toOptions(makes), values.isMakeOther);
  const modelOptions = withOther(toOptions(models), values.isModelOther);

  return (
    <Card padding="lg">
      <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
        <h2 className={styles.section}>بيانات المركبة</h2>
        <div className={styles.twoColumns}>
          <div className={styles.stack}>
            <Dropdown
              label="الصانع"
              placeholder="اختر الصانع"
              emptyText="لا نتائج"
              loading={!makes}
              options={makeOptions}
              value={values.isMakeOther ? OTHER : values.makeId}
              onChange={(makeId) => update({ makeId, isMakeOther: false, modelId: null, isModelOther: false, modelOtherName: '' })}
              create={{
                label: 'أخرى: اكتب اسم الصانع',
                labelForText: () => 'أخرى: اكتب اسم الصانع',
                onCreate: () => update({ makeId: null, isMakeOther: true, modelId: null, isModelOther: false }),
              }}
              error={values.isMakeOther ? undefined : makeError}
            />
            {values.isMakeOther && (
              <TextField label="اسم الصانع" value={values.makeOtherName} error={makeError}
                onChange={(event) => update({ makeOtherName: event.target.value })} />
            )}
          </div>
          <div className={styles.stack}>
            {values.isMakeOther ? (
              <TextField label="الطراز" placeholder="اكتب الطراز" value={values.modelOtherName} error={modelError}
                onChange={(event) => update({ modelOtherName: event.target.value })} />
            ) : (
              <>
                <Dropdown
                  label="الطراز"
                  placeholder={values.makeId ? 'اختر الطراز' : 'اختر الصانع أولًا'}
                  emptyText="لا نتائج"
                  disabled={!values.makeId}
                  loading={Boolean(values.makeId) && !models}
                  options={modelOptions}
                  value={values.isModelOther ? OTHER : values.modelId}
                  onChange={(modelId) => update({ modelId, isModelOther: false })}
                  create={values.makeId ? {
                    label: 'أخرى: اكتب اسم الطراز',
                    labelForText: () => 'أخرى: اكتب اسم الطراز',
                    onCreate: () => update({ modelId: null, isModelOther: true }),
                  } : undefined}
                  error={values.isModelOther ? undefined : modelError}
                />
                {values.isModelOther && (
                  <TextField label="اسم الطراز" value={values.modelOtherName} error={modelError}
                    onChange={(event) => update({ modelOtherName: event.target.value })} />
                )}
              </>
            )}
          </div>
        </div>

        <div className={styles.twoColumns}>
          <Dropdown
            label="سنة الصنع"
            placeholder="اختر السنة"
            emptyText="لا نتائج"
            options={years}
            value={values.modelYear ? String(values.modelYear) : null}
            onChange={(year) => update({ modelYear: Number(year) })}
            error={errorFor('modelYear')}
          />
        </div>

        <div className={styles.plate}>
          <PlateInput label="رقم اللوحة" help={PLATE_HELP} value={values.plate} error={plateError}
            onChange={(plate) => update({ plate })} />
          {sendsPlateFirst && <p className={styles.hint}><Info size={16} aria-hidden="true" />{PLATE_BUYER_HINT}</p>}
        </div>

        <h2 className={styles.section}>بيانات إضافية</h2>
        <div className={styles.twoColumns}>
          <TextField label="الاسم المختصر (اختياري)" placeholder="مثل: سيارة البيت" value={values.nickname}
            error={errorFor('nickname')} onChange={(event) => update({ nickname: event.target.value })} />
          <div className={styles.stack}>
            <Dropdown
              label="اللون (اختياري)"
              placeholder="اختر اللون"
              emptyText="لا نتائج"
              options={COLORS.map((color) => ({ value: color, label: COLOR_LABELS[color] }))}
              value={values.color}
              onChange={(color) => update({ color: color as VehicleColor })}
              onClear={() => update({ color: null, colorOtherName: '' })}
            />
            {values.color === 'Other' && (
              <TextField label="اسم اللون" value={values.colorOtherName} error={errorFor('colorOtherName')}
                onChange={(event) => update({ colorOtherName: event.target.value })} />
            )}
          </div>
        </div>

        <div className={styles.twoColumns}>
          <NumberField id={ODOMETER_FIELD_ID} label="العداد (اختياري)" unit="كم" value={values.odometerKm}
            error={errorFor('odometerKm')} onChange={(odometerKm) => update({ odometerKm })} />
          <TextField label="رقم الهيكل (VIN) (اختياري)" placeholder="17 حرفًا ورقمًا" dir="ltr" className={styles.vin}
            autoCapitalize="characters" spellCheck={false} value={values.vin} error={errorFor('vin')}
            onChange={(event) => update({ vin: event.target.value })} />
        </div>

        <OptionCards
          label="نوع المحرك (اختياري)"
          options={(Object.keys(ENGINE_LABELS) as EngineType[]).map((engine) => ({ value: engine, label: ENGINE_LABELS[engine] }))}
          value={values.engineType}
          onChange={(engine) => update({ engineType: engine as EngineType, fuelGrade: hasFuelGrade(engine as EngineType) ? values.fuelGrade : null })}
          clear={{ label: 'مسح الاختيار', onClear: () => update({ engineType: null, fuelGrade: null }) }}
        />
        {hasFuelGrade(values.engineType) && (
          <div className={styles.twoColumns}>
            <OptionCards
              label="نوع الوقود (اختياري)"
              options={(Object.keys(FUEL_LABELS) as FuelGrade[]).map((fuel) => ({ value: fuel, label: FUEL_LABELS[fuel] }))}
              value={values.fuelGrade}
              onChange={(fuel) => update({ fuelGrade: fuel as FuelGrade })}
              clear={{ label: 'مسح الاختيار', onClear: () => update({ fuelGrade: null }) }}
            />
          </div>
        )}

        {banner && (
          <Banner status={banner.notice.tone}>
            {banner.notice.text}
            {banner.isNotFound && <>{' '}<Link className="link" to="/vehicles">العودة إلى مركباتي</Link></>}
          </Banner>
        )}

        <div className={styles.actions}>
          <Button type="submit" className={styles.action} loading={isSaving} disabled={requiresChange && !isDirty}>
            {isSaving ? 'جارٍ الحفظ' : 'حفظ'}
          </Button>
          <Button variant="secondary" className={styles.action} disabled={isSaving} onClick={onCancel}>إلغاء</Button>
        </div>

        <Dialog
          open={isAskingOdometer}
          title="القراءة أقل من المحفوظة"
          onClose={reviewReading}
          initialFocus={reviewButton}
          actions={(
            <>
              <Button onClick={() => { setIsAskingOdometer(false); void send(); }}>احفظ</Button>
              <Button variant="secondary" ref={reviewButton} onClick={reviewReading}>راجع القراءة</Button>
            </>
          )}
        >
          القراءة الجديدة أقل من المحفوظة ({formatOdometer(savedOdometerKm ?? 0)} كم). هل تحفظها؟
        </Dialog>
        {leaveDialog}
      </form>
    </Card>
  );
}
