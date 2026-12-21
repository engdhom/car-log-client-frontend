import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, House, LogOut, User } from 'lucide-react';
import { AccountMenu as PackageAccountMenu, type AccountMenuItem } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectProfile } from '../accountSelectors';
import { loadProfile, signOut } from '../accountSlice';
import { ACCOUNT_HOME } from './RouteGuards';
import { VEHICLES_PATH } from '../vehiclesLink';

/** Account button + menu in the top bar: الرئيسية, مركباتي (when vehicles exist), الملف التعريفي, تسجيل الخروج (FR-13, FR-4). */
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

  const items: AccountMenuItem[] = [
    { label: 'الرئيسية', icon: House, onSelect: () => navigate(ACCOUNT_HOME) },
    ...(VEHICLES_PATH ? [{ label: 'مركباتي', icon: Car, onSelect: () => navigate(VEHICLES_PATH!) }] : []),
    { label: 'الملف التعريفي', icon: User, onSelect: () => navigate('/account/profile') },
    { label: 'تسجيل الخروج', icon: LogOut, onSelect: () => void handleSignOut() },
  ];

  return (
    <PackageAccountMenu
      label="قائمة الحساب"
      name={profile?.fullName ?? ''}
      email={profile?.email ?? ''}
      items={items}
    />
  );
}
