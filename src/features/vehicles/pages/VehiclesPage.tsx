import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Plus } from 'lucide-react';
import { Banner, Button, Card, EmptyState } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { GENERAL_ERROR } from '../../../shared/http/problemNotice';
import { loadVehicles } from '../vehiclesSlice';
import { selectVehicleCards, selectVehicleCardsStatus } from '../vehiclesSelectors';
import { VehicleCardLink } from '../components/VehicleCardLink';
import styles from './vehiclePages.module.css';

/** FR-9: my vehicles · VEHICLE_SCREENS §2.2 */
export function VehiclesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cards = useAppSelector(selectVehicleCards);
  const status = useAppSelector(selectVehicleCardsStatus);

  // Always fresh when the page opens (another tab may have changed the list).
  useEffect(() => { void dispatch(loadVehicles()); }, [dispatch]);

  const addVehicle = () => navigate('/vehicles/new');
  const active = cards?.filter((card) => card.status === 'Active') ?? [];
  const sold = cards?.filter((card) => card.status === 'Sold') ?? [];

  return (
    <div className={`${styles.page} ${styles.wide}`}>
      <div className={styles.heading}>
        <h1 className={styles.title}>مركباتي</h1>
        <Button icon={Plus} onClick={addVehicle}>إضافة مركبة</Button>
      </div>

      {!cards && status === 'failed' && <Banner status="danger">{GENERAL_ERROR}</Banner>}
      {!cards && status !== 'failed' && (
        <div className={styles.grid} aria-busy="true" aria-label="جارٍ التحميل">
          {[0, 1, 2].map((index) => <div key={index} className={styles.skeleton} />)}
        </div>
      )}

      {cards && cards.length === 0 && (
        <Card padding="lg">
          <EmptyState
            icon={Car}
            title="لم تضف أي مركبة بعد"
            description="أضف مركبتك لتحفظ بياناتها في مكان واحد."
            action={<Button size="lg" onClick={addVehicle}>أضف مركبتك الأولى</Button>}
          />
        </Card>
      )}

      {active.length > 0 && (
        <div className={styles.grid}>
          {active.map((card) => <VehicleCardLink key={`${card.kind}-${card.id}`} card={card} />)}
        </div>
      )}
      {sold.length > 0 && (
        <>
          <h2 className={styles.group}>المبيعة</h2>
          <div className={styles.grid}>
            {sold.map((card) => <VehicleCardLink key={`${card.kind}-${card.id}`} card={card} />)}
          </div>
        </>
      )}
    </div>
  );
}
