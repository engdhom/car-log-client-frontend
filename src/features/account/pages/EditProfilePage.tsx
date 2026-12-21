import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banner, Button, Card, Dropdown, OptionCards, Spinner, TextField, useToast, type DropdownOption,
} from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { useLeaveGuard } from '../../../shared/forms/useLeaveGuard';
import {
  loadCities, loadCountries, loadRegions, selectCities, selectCountries, selectRegions, type Country,
} from '../../locations';
import type { Gender, Profile } from '../account.types';
import { selectIsSignedIn, selectProfile } from '../accountSelectors';
import { loadProfile, updateProfile } from '../accountSlice';
import {
  CITY_NOT_IN_REGION, DETAILS_SAVED, GENERAL_ERROR, INVALID_VALUE, REGION_NOT_IN_COUNTRY, fieldMessage, generalNotice, ruleMessage,
  type Notice,
} from '../accountMessages';
import { cleanFullName, fullNameRule } from '../accountValidation';
import { SAUDI_DIAL_CODE, phoneCountryFor, splitTypedCode, toE164 } from '../phoneNumber';
import styles from './EditProfilePage.module.css';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';

interface FormValues {
  fullName: string;
  countryId: string | null;
  regionId: string | null;
  cityId: string | null;
  /** The country chosen in the mobile code list (codes like +1 are shared, so the list holds countries). */
  phoneCountryId: string | null;
  phoneDigits: string;
  gender: Gender | null;
}

/** Built once the countries list is loaded, because the mobile code list comes from it. */
function valuesFrom(profile: Profile, countries: Country[]): FormValues {
  const phoneCountry = profile.phoneNumber
    ? phoneCountryFor(profile.phoneNumber, profile.country?.id ?? null, countries)
    : countries.find((country) => country.callingCode === SAUDI_DIAL_CODE);
  return {
    fullName: profile.fullName,
    countryId: profile.country?.id ?? null,
    regionId: profile.region?.id ?? null,
    cityId: profile.city?.id ?? null,
    phoneCountryId: phoneCountry?.id ?? null,
    phoneDigits: profile.phoneNumber && phoneCountry?.callingCode
      ? profile.phoneNumber.slice(phoneCountry.callingCode.length)
      : profile.phoneNumber ?? '',
    gender: profile.gender,
  };
}

/** The code list does not count as a change while no number is typed. */
const sameValues = (first: FormValues, second: FormValues) =>
  (Object.keys(first) as Array<keyof FormValues>).every((key) =>
    key === 'phoneCountryId' && !first.phoneDigits.trim() && !second.phoneDigits.trim() ? true : first[key] === second[key]);

/**
 * Country code menu (ACCOUNT_SCREENS §2.7): each option is a country, since codes like +1 are shared (FR-6);
 * countries without a code are left out. The closed field shows the code only, the menu shows the name with the
 * code on the end side, and search matches either.
 */
const phoneCountryOptions = (countries: Country[]): DropdownOption[] =>
  countries
    .filter((country): country is Country & { callingCode: string } => country.callingCode !== null)
    .map((country, index) => ({
      value: country.id,
      label: country.nameAr,
      triggerLabel: country.callingCode,
      endText: country.callingCode,
      searchKeys: [country.callingCode.slice(1), country.callingCode],
      dividerBefore: index === 1,
    }));

const toOptions = (places: Array<{ id: string; nameAr: string }> | null | undefined): DropdownOption[] =>
  (places ?? []).map((place) => ({ value: place.id, label: place.nameAr }));

/** The server lists Saudi Arabia first (D-12); a divider separates it from the other countries. */
const countryOptions = (countries: Array<{ id: string; nameAr: string }> | null): DropdownOption[] =>
  toOptions(countries).map((option, index) => (index === 1 ? { ...option, dividerBefore: true } : option));

function locationError(problem: ApiProblem | null) {
  if (problem?.code !== 'InvalidLocation') return null;
  if (problem.extras.field === 'regionId') return REGION_NOT_IN_COUNTRY;
  if (problem.extras.field === 'cityId') return CITY_NOT_IN_REGION;
  return INVALID_VALUE;
}

function EditForm({ profile, countries }: { profile: Profile; countries: Country[] }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const initial = useMemo(() => valuesFrom(profile, countries), [profile, countries]);
  const [values, setValues] = useState(initial);
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { containerRef, focusFirstError } = useFocusFirstError();

  const regions = useAppSelector(selectRegions(values.countryId));
  const cities = useAppSelector(selectCities(values.regionId));
  const chosenCountry = countries.find((country) => country.id === values.countryId);
  const showRegionAndCity = !chosenCountry || chosenCountry.hasRegions;

  useEffect(() => {
    if (values.countryId && chosenCountry?.hasRegions && !regions) void dispatch(loadRegions(values.countryId));
  }, [dispatch, values.countryId, chosenCountry, regions]);
  useEffect(() => { if (values.regionId && !cities) void dispatch(loadCities(values.regionId)); }, [dispatch, values.regionId, cities]);

  const isDirty = !sameValues(values, initial);
  // Leaving with unsaved changes asks first (FR-6), unless the session ended (then sign-in must open).
  const { leaveDialog, leaveWithoutAsking } = useLeaveGuard(isDirty, isSignedIn);

  const update = (change: Partial<FormValues>) => setValues((current) => ({ ...current, ...change }));

  /**
   * A number typed with «+» chooses its own code (BUG-WEB-01): the menu moves to that country and the field keeps
   * the rest. Returns the values to check, or null when the typed code is unknown.
   */
  function withTypedCode(current: FormValues): FormValues | null {
    const typed = splitTypedCode(current.phoneDigits, countries.map((country) => country.callingCode));
    if (typed === undefined) return current;
    if (typed === null) return null;
    const country = phoneCountryFor(typed.callingCode, current.countryId, countries);
    return { ...current, phoneCountryId: country?.id ?? current.phoneCountryId, phoneDigits: typed.rest };
  }

  function applyTypedCode() {
    const resolved = withTypedCode(values);
    if (resolved && resolved !== values) setValues(resolved);
  }

  /** The number to save (null when empty), or the rule it breaks. */
  function resolvePhone(current: FormValues): { phoneNumber: string | null; rule: string | null } {
    if (!current.phoneDigits.trim()) return { phoneNumber: null, rule: null };
    const resolved = withTypedCode(current);
    const callingCode = countries.find((country) => country.id === resolved?.phoneCountryId)?.callingCode ?? SAUDI_DIAL_CODE;
    const phoneNumber = resolved ? toE164(callingCode, resolved.phoneDigits) : null;
    return phoneNumber ? { phoneNumber, rule: null } : { phoneNumber: null, rule: 'PhoneNumberInvalid' };
  }

  const { ruleOf, changedSinceSubmit, submit, handleBlur } = useFieldErrors(values, (current) => ({
    fullName: fullNameRule(current.fullName),
    phoneDigits: resolvePhone(current).rule,
  }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    applyTypedCode();
    const { phoneNumber } = resolvePhone(values);
    setProblem(null);
    if (submit()) {
      focusFirstError();
      return;
    }

    setIsSaving(true);
    const action = await dispatch(updateProfile({
      fullName: cleanFullName(values.fullName),
      countryId: values.countryId,
      regionId: showRegionAndCity ? values.regionId : null,
      cityId: showRegionAndCity ? values.cityId : null,
      phoneNumber,
      gender: values.gender,
    }));
    setIsSaving(false);
    if (updateProfile.fulfilled.match(action)) {
      showToast({ message: DETAILS_SAVED });
      leaveWithoutAsking('/account/profile');
      return;
    }
    // A lost connection keeps the values in the form. An ended session redirects to sign-in by itself.
    setProblem(action.payload ?? null);
    focusFirstError();
  }

  // A server answer about the place goes once the country, region or city changes (DESIGN_SYSTEM §7.2).
  const placeChanged = (['countryId', 'regionId', 'cityId'] as const).some(changedSinceSubmit);
  const locationText = placeChanged ? null : locationError(problem);
  const banner: Notice | null = locationText
    ? { tone: 'danger', text: locationText }
    : problem && !['ValidationFailed', 'SessionExpired'].includes(problem.code) ? generalNotice(problem) : null;

  return (
    <Card padding="lg">
    <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
      <TextField label="الاسم الكامل" value={values.fullName} autoComplete="name"
        onChange={(event) => update({ fullName: event.target.value })}
        error={ruleMessage(ruleOf('fullName')) ?? (changedSinceSubmit('fullName') ? undefined : fieldMessage(problem, 'fullName'))} />

      <p className={styles.section}>بيانات اختيارية</p>

      <div className={styles.locationRow}>
        <Dropdown
          label="الدولة"
          placeholder="اختر الدولة"
          emptyText="لا توجد نتائج"
          options={countryOptions(countries)}
          value={values.countryId}
          onChange={(countryId) => update({ countryId, regionId: null, cityId: null })}
          onClear={() => update({ countryId: null, regionId: null, cityId: null })}
        />
        {showRegionAndCity && (
          <>
            <Dropdown
              label="المنطقة"
              placeholder={values.countryId ? 'اختر المنطقة' : 'اختر الدولة أولًا'}
              emptyText="لا توجد نتائج"
              disabled={!values.countryId}
              loading={Boolean(values.countryId) && !regions}
              options={toOptions(regions)}
              value={values.regionId}
              onChange={(regionId) => update({ regionId, cityId: null })}
              onClear={() => update({ regionId: null, cityId: null })}
            />
            <Dropdown
              label="المدينة"
              placeholder={values.regionId ? 'اختر المدينة' : 'اختر المنطقة أولًا'}
              emptyText="لا توجد نتائج"
              disabled={!values.regionId}
              loading={Boolean(values.regionId) && !cities}
              options={toOptions(cities)}
              value={values.cityId}
              onChange={(cityId) => update({ cityId })}
              onClear={() => update({ cityId: null })}
            />
          </>
        )}
      </div>

      <div className={styles.twoColumns}>
        <div className={styles.phone}>
          <span className={styles.phoneLabel} aria-hidden="true">رقم الجوال</span>
          <div className={styles.phoneControls} dir="ltr">
            {/* The pair reads left to right, but the menu follows the page: name on the start side, code on the end side. */}
            <div className={styles.dialCode} dir="rtl">
              <Dropdown
                label="رمز الدولة"
                hideLabel
                menuMinWidth={280}
                emptyText="لا توجد نتائج"
                options={phoneCountryOptions(countries)}
                value={values.phoneCountryId}
                onChange={(phoneCountryId) => update({ phoneCountryId })}
              />
            </div>
            <div className={styles.phoneNumber}>
              <TextField label="رقم الجوال" hideLabel type="tel" inputMode="tel" autoComplete="tel-national" dir="ltr"
                value={values.phoneDigits}
                onChange={(event) => update({ phoneDigits: event.target.value })}
                onBlur={applyTypedCode}
                error={ruleMessage(ruleOf('phoneDigits'))
                  ?? (changedSinceSubmit('phoneDigits') || changedSinceSubmit('phoneCountryId') ? undefined : fieldMessage(problem, 'phoneNumber'))} />
            </div>
          </div>
        </div>

        <OptionCards
          label="الجنس"
          options={[{ value: 'Male', label: 'ذكر' }, { value: 'Female', label: 'أنثى' }]}
          value={values.gender}
          onChange={(gender) => update({ gender: gender as Gender })}
          clear={{ label: 'مسح الاختيار', onClear: () => update({ gender: null }) }}
        />
      </div>

      {banner && <Banner status={banner.tone}>{banner.text}</Banner>}

      <div className={styles.actions}>
        <Button type="submit" className={styles.action} loading={isSaving} disabled={!isDirty}>
          {isSaving ? 'جارٍ الحفظ' : 'حفظ'}
        </Button>
        <Button variant="secondary" className={styles.action} onClick={() => navigate('/account/profile')}>إلغاء</Button>
      </div>

      {leaveDialog}
    </form>
    </Card>
  );
}

/** FR-6: edit details · ACCOUNT_SCREENS §2.7 */
export function EditProfilePage() {
  const dispatch = useAppDispatch();
  const profile = useAppSelector(selectProfile);
  const countries = useAppSelector(selectCountries);
  const [hasCountriesFailed, setHasCountriesFailed] = useState(false);

  useEffect(() => { if (!profile) void dispatch(loadProfile()); }, [dispatch, profile]);
  // The form needs the countries list: it also feeds the mobile code list.
  useEffect(() => {
    if (countries || hasCountriesFailed) return;
    void dispatch(loadCountries()).then((action) => { if (loadCountries.rejected.match(action)) setHasCountriesFailed(true); });
  }, [dispatch, countries, hasCountriesFailed]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>تعديل البيانات</h1>
      {hasCountriesFailed && (
        <Banner status="danger">
          {GENERAL_ERROR}{' '}
          <button type="button" className="link" onClick={() => setHasCountriesFailed(false)}>إعادة المحاولة</button>
        </Banner>
      )}
      {!hasCountriesFailed && (profile && countries
        ? <EditForm profile={profile} countries={countries} />
        : <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>)}
    </div>
  );
}
