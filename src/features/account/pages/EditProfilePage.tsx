import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import {
  Banner, Button, Card, Dialog, Dropdown, OptionCards, Spinner, TextField, useToast, type DropdownOption,
} from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import {
  loadCities, loadCountries, loadRegions, selectCities, selectCountries, selectRegions,
} from '../../locations';
import type { Gender, Profile } from '../account.types';
import { selectIsSignedIn, selectProfile } from '../accountSelectors';
import { loadProfile, updateProfile } from '../accountSlice';
import {
  CITY_NOT_IN_REGION, DETAILS_SAVED, GENERAL_ERROR, INVALID_VALUE, REGION_NOT_IN_COUNTRY, fieldMessage, ruleMessage,
} from '../accountMessages';
import { cleanFullName, fullNameRule } from '../accountValidation';
import { DIAL_CODES, SAUDI_DIAL_CODE, splitE164, toE164 } from '../phoneNumber';
import styles from './EditProfilePage.module.css';

interface FormValues {
  fullName: string;
  countryId: string | null;
  regionId: string | null;
  cityId: string | null;
  dialCode: string;
  phoneDigits: string;
  gender: Gender | null;
}

function valuesFrom(profile: Profile): FormValues {
  const phone = profile.phoneNumber ? splitE164(profile.phoneNumber) : { dialCode: SAUDI_DIAL_CODE, number: '' };
  return {
    fullName: profile.fullName,
    countryId: profile.country?.id ?? null,
    regionId: profile.region?.id ?? null,
    cityId: profile.city?.id ?? null,
    dialCode: phone.dialCode,
    phoneDigits: phone.number,
    gender: profile.gender,
  };
}

/** The country code does not count as a change while no number is typed. */
const sameValues = (first: FormValues, second: FormValues) =>
  (Object.keys(first) as Array<keyof FormValues>).every((key) =>
    key === 'dialCode' && !first.phoneDigits.trim() && !second.phoneDigits.trim() ? true : first[key] === second[key]);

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

function EditForm({ profile }: { profile: Profile }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const initial = useMemo(() => valuesFrom(profile), [profile]);
  const [values, setValues] = useState(initial);
  const [nameRule, setNameRule] = useState<string | null>(null);
  const [phoneRule, setPhoneRule] = useState<string | null>(null);
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLeavingAllowed, setIsLeavingAllowed] = useState(false);

  const countries = useAppSelector(selectCountries);
  const regions = useAppSelector(selectRegions(values.countryId));
  const cities = useAppSelector(selectCities(values.regionId));
  const chosenCountry = countries?.find((country) => country.id === values.countryId);
  const showRegionAndCity = !chosenCountry || chosenCountry.hasRegions;

  useEffect(() => { if (!countries) void dispatch(loadCountries()); }, [dispatch, countries]);
  useEffect(() => {
    if (values.countryId && chosenCountry?.hasRegions && !regions) void dispatch(loadRegions(values.countryId));
  }, [dispatch, values.countryId, chosenCountry, regions]);
  useEffect(() => { if (values.regionId && !cities) void dispatch(loadCities(values.regionId)); }, [dispatch, values.regionId, cities]);

  const isDirty = !sameValues(values, initial);
  // Leaving with unsaved changes asks first (FR-6), unless the session ended (then sign-in must open).
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    isDirty && isSignedIn && !isLeavingAllowed && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!isLeavingAllowed) return;
    showToast({ message: DETAILS_SAVED });
    navigate('/account/profile');
  }, [isLeavingAllowed, navigate, showToast]);

  const update = (change: Partial<FormValues>) => setValues((current) => ({ ...current, ...change }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const checkedName = fullNameRule(values.fullName);
    const phoneNumber = values.phoneDigits.trim() ? toE164(values.dialCode, values.phoneDigits) : null;
    const checkedPhone = values.phoneDigits.trim() && !phoneNumber ? 'PhoneNumberInvalid' : null;
    setNameRule(checkedName);
    setPhoneRule(checkedPhone);
    setProblem(null);
    if (checkedName || checkedPhone) return;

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
      setIsLeavingAllowed(true);
      return;
    }
    // A lost connection keeps the values in the form. An ended session redirects to sign-in by itself.
    setProblem(action.payload ?? null);
  }

  const bannerText = locationError(problem)
    ?? (problem && !['ValidationFailed', 'SessionExpired'].includes(problem.code) ? GENERAL_ERROR : null);

  return (
    <Card padding="lg">
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField label="الاسم الكامل" value={values.fullName} autoComplete="name"
        onChange={(event) => update({ fullName: event.target.value })}
        error={ruleMessage(nameRule) ?? fieldMessage(problem, 'fullName')} />

      <p className={styles.section}>بيانات اختيارية</p>

      <div className={styles.locationRow}>
        <Dropdown
          label="الدولة"
          placeholder="اختر الدولة"
          emptyText="لا توجد نتائج"
          loading={!countries}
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
            <div className={styles.dialCode}>
              <Dropdown
                label="رمز الدولة"
                hideLabel
                emptyText="لا توجد نتائج"
                options={DIAL_CODES.map((code) => ({ value: code, label: code }))}
                value={values.dialCode}
                onChange={(dialCode) => update({ dialCode })}
              />
            </div>
            <div className={styles.phoneNumber}>
              <TextField label="رقم الجوال" hideLabel type="tel" inputMode="tel" autoComplete="tel-national" dir="ltr"
                value={values.phoneDigits}
                onChange={(event) => { update({ phoneDigits: event.target.value }); setPhoneRule(null); }}
                error={ruleMessage(phoneRule) ?? fieldMessage(problem, 'phoneNumber')} />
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

      {bannerText && <Banner status="danger">{bannerText}</Banner>}

      <div className={styles.actions}>
        <Button type="submit" className={styles.action} loading={isSaving} disabled={!isDirty}>
          {isSaving ? 'جارٍ الحفظ' : 'حفظ'}
        </Button>
        <Button variant="secondary" className={styles.action} onClick={() => navigate('/account/profile')}>إلغاء</Button>
      </div>

      <Dialog
          open={blocker.state === 'blocked'}
          title="لديك تغييرات غير محفوظة"
          onClose={() => blocker.reset?.()}
          actions={(
            <>
              <Button variant="danger" onClick={() => blocker.proceed?.()}>غادر دون حفظ</Button>
              <Button variant="secondary" onClick={() => blocker.reset?.()}>ابقَ هنا</Button>
            </>
          )}
        >
          هل تريد المغادرة؟ ستضيع التغييرات التي لم تحفظها.
      </Dialog>
    </form>
    </Card>
  );
}

/** FR-6: edit details · ACCOUNT_SCREENS §2.7 */
export function EditProfilePage() {
  const dispatch = useAppDispatch();
  const profile = useAppSelector(selectProfile);

  useEffect(() => { if (!profile) void dispatch(loadProfile()); }, [dispatch, profile]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>تعديل البيانات</h1>
      {profile ? <EditForm profile={profile} /> : <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>}
    </div>
  );
}
