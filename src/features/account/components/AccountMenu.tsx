import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { AccountMenu as PackageAccountMenu } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectProfile } from '../accountSelectors';
import { loadProfile, signOut } from '../accountSlice';

/** Account button + menu in the top bar (ACCOUNT_SCREENS §1.2, FR-4). */
export function AccountMenu() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const profile = useAppSelector(selectProfile);

  useEffect(() => {
    if (!profile) void dispatch(loadProfile());
  }, [dispatch, profile]);

  async function handleSignOut() {
    // No confirmation (FR-4 criterion 5); the browser tokens are cleared even if the server fails (D-27).
    await dispatch(signOut());
    navigate('/login', { replace: true });
  }

  return (
    <PackageAccountMenu
      label="قائمة الحساب"
      name={profile?.fullName ?? ''}
      email={profile?.email ?? ''}
      items={[
        { label: 'الملف التعريفي', icon: User, onSelect: () => navigate('/account/profile') },
        { label: 'تسجيل الخروج', icon: LogOut, onSelect: () => void handleSignOut() },
      ]}
    />
  );
}
