import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car } from 'lucide-react';
import { Button } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectProfile } from '../accountSelectors';
import { loadProfile } from '../accountSlice';
import { VEHICLES_PATH } from '../vehiclesLink';
import styles from './HomePage.module.css';

/** FR-13: the account home page. Only a welcome line (and «مركباتي» once vehicles exist); a dashboard comes later (D-57, D-60). */
export function HomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const profile = useAppSelector(selectProfile);

  useEffect(() => {
    if (!profile) void dispatch(loadProfile());
  }, [dispatch, profile]);

  return (
    <section className={styles.home}>
      <h1 className={styles.welcome}>{profile ? `أهلًا، ${profile.fullName}` : 'أهلًا'}</h1>
      {VEHICLES_PATH && (
        <Button size="lg" icon={Car} onClick={() => navigate(VEHICLES_PATH!)}>مركباتي</Button>
      )}
    </section>
  );
}
