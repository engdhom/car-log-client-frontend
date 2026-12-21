import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Globe, Lock, MapPin, Pencil, Phone, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Avatar, Banner, Button, Card, Icon, ProgressBar, Spinner } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectProfile, selectProfileStatus } from '../accountSelectors';
import { loadProfile } from '../accountSlice';
import { GENERAL_ERROR } from '../accountMessages';
import { formatPhoneNumber } from '../phoneNumber';
import styles from './ProfilePage.module.css';

const GENDER_LABELS = { Male: 'ذكر', Female: 'أنثى' } as const;

function Row({ icon, label, value }: { icon: LucideIcon; label: string; value: string | null | undefined }) {
  return (
    <div className={styles.row}>
      <dt><Icon icon={icon} size="sm" />{label}</dt>
      <dd className={value ? undefined : styles.empty}>{value || 'غير محدد'}</dd>
    </div>
  );
}

/** FR-5: profile · ACCOUNT_SCREENS §2.6 */
export function ProfilePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const profile = useAppSelector(selectProfile);
  const status = useAppSelector(selectProfileStatus);

  useEffect(() => {
    void dispatch(loadProfile());
  }, [dispatch]);

  if (!profile) {
    return status === 'failed'
      ? <Banner status="danger">{GENERAL_ERROR}</Banner>
      : <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;
  }

  const editProfile = () => navigate('/account/profile/edit');
  const isComplete = profile.completedOptionalCount >= profile.totalOptionalCount;

  return (
    <div className={styles.column}>
      <div className={styles.heading}>
        <h1 className={styles.title}>الملف التعريفي</h1>
        <Button variant="secondary" icon={Pencil} onClick={editProfile}>تعديل</Button>
      </div>

      {!isComplete && (
        <Card className={styles.completion}>
          <div className={styles.completionText}>
            <b>أكملت {profile.completedOptionalCount} من {profile.totalOptionalCount} بيانات اختيارية</b>
            <ProgressBar size="md" value={profile.completedOptionalCount} max={profile.totalOptionalCount} label="اكتمال البيانات الاختيارية" />
          </div>
          <Button variant="secondary" onClick={editProfile}>أكمل بياناتك</Button>
        </Card>
      )}

      <Card padding="lg">
        <div className={styles.identity}>
          <Avatar name={profile.fullName} size="lg" />
          <div>
            <p className={styles.name}>{profile.fullName}</p>
            <p className={styles.email}><bdi>{profile.email}</bdi><Icon icon={Lock} size="sm" label="لا يمكن تعديل البريد" /></p>
          </div>
        </div>
        <dl className={styles.rows}>
          <Row icon={Globe} label="الدولة" value={profile.country?.nameAr} />
          <Row icon={MapPin} label="المنطقة" value={profile.region?.nameAr} />
          <Row icon={Building2} label="المدينة" value={profile.city?.nameAr} />
          <div className={styles.row}>
            <dt><Icon icon={Phone} size="sm" />رقم الجوال</dt>
            {profile.phoneNumber
              ? <dd><bdi dir="ltr">{formatPhoneNumber(profile.phoneNumber)}</bdi></dd>
              : <dd className={styles.empty}>غير محدد</dd>}
          </div>
          <Row icon={User} label="الجنس" value={profile.gender ? GENDER_LABELS[profile.gender] : null} />
        </dl>
      </Card>
    </div>
  );
}
