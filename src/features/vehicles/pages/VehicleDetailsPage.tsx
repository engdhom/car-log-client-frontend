import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { Banner, Button, Card, Dialog, PlateTag, Spinner, useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { generalNotice, type Notice } from '../../../shared/http/problemNotice';
import { formatDate } from '../../../shared/utils/dates';
import { deleteVehicle } from '../vehiclesSlice';
import type { VehicleDetails } from '../vehicles.types';
import {
  ENGINE_LABELS, FUEL_LABELS, colorName, formatOdometer, hasFuelGrade, makeAndModel, makeName, modelName, vehicleName,
} from '../vehicleDisplay';
import { NOT_SPECIFIED, VEHICLE_DELETED } from '../vehicleMessages';
import { BackLink } from '../components/BackLink';
import { ColorChip } from '../components/ColorChip';
import { VehicleNotFound } from './VehicleNotFound';
import { useVehicle } from './useVehicle';
import styles from './vehiclePages.module.css';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      {children ? <dd>{children}</dd> : <dd className={styles.empty}>{NOT_SPECIFIED}</dd>}
    </div>
  );
}

function DeleteDialog({ vehicle, open, onClose }: { vehicle: VehicleDetails; open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [failure, setFailure] = useState<Notice | null>(null);

  async function confirmDelete() {
    setIsDeleting(true);
    setFailure(null);
    const action = await dispatch(deleteVehicle(vehicle.id));
    setIsDeleting(false);
    // Already deleted in another tab also answers 204 (FR-12).
    if (deleteVehicle.fulfilled.match(action)) {
      showToast({ message: VEHICLE_DELETED });
      navigate('/vehicles');
      return;
    }
    if (action.payload?.code !== 'SessionExpired') setFailure(generalNotice(action.payload));
  }

  const close = () => { if (!isDeleting) { setFailure(null); onClose(); } };

  return (
    <Dialog
      open={open}
      title={`حذف ${vehicleName(vehicle)}؟`}
      onClose={close}
      actions={(
        <>
          <Button variant="danger" loading={isDeleting} onClick={() => void confirmDelete()}>{isDeleting ? 'جارٍ الحذف' : 'حذف'}</Button>
          <Button variant="secondary" disabled={isDeleting} onClick={close}>إلغاء</Button>
        </>
      )}
    >
      ستختفي المركبة من قائمتك، ولا يمكن استرجاعها.
      {failure && <Banner status={failure.tone}>{failure.text}</Banner>}
    </Dialog>
  );
}

/** FR-10: vehicle details · VEHICLE_SCREENS §2.4 */
export function VehicleDetailsPage() {
  const { vehicleId = '' } = useParams();
  const navigate = useNavigate();
  const { vehicle, problem } = useVehicle(vehicleId);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  if (problem?.code === 'VehicleNotFound') {
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><VehicleNotFound /></div>;
  }
  if (problem) {
    const notice = generalNotice(problem);
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><Banner status={notice.tone}>{notice.text}</Banner></div>;
  }
  if (!vehicle) return <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;

  const color = colorName(vehicle);

  return (
    <div className={`${styles.page} ${styles.details}`}>
      <BackLink to="/vehicles">مركباتي</BackLink>
      <div className={styles.heading}>
        <div>
          <h1 className={styles.title}>{vehicleName(vehicle)}</h1>
          <p className={styles.subtitle}>{makeAndModel(vehicle)} · {vehicle.modelYear}</p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="secondary" icon={Pencil} onClick={() => navigate(`/vehicles/${vehicle.id}/edit`)}>تعديل</Button>
          <Button variant="dangerOutline" icon={Trash2} onClick={() => setIsDeleteOpen(true)}>حذف</Button>
        </div>
      </div>

      <Card padding="lg" className={styles.hero}>
        <PlateTag value={vehicle.plate} size="lg" />
        <div className={styles.odometer}>
          <span className={styles.odometerLabel}>العداد</span>
          {vehicle.odometerKm === null
            ? <span className={styles.odometerEmpty}>{NOT_SPECIFIED}</span>
            : <span className={styles.odometerValue}><bdi>{formatOdometer(vehicle.odometerKm)}</bdi> كم</span>}
        </div>
      </Card>

      <Card padding="lg">
        <dl className={styles.rows}>
          <Row label="الصانع">{makeName(vehicle)}</Row>
          <Row label="الطراز">{modelName(vehicle)}</Row>
          <Row label="سنة الصنع">{vehicle.modelYear}</Row>
          <Row label="اللون">{vehicle.color && color ? <ColorChip color={vehicle.color} name={color} /> : null}</Row>
          <Row label="الاسم المختصر">{vehicle.nickname}</Row>
          <Row label="رقم الهيكل (VIN)">{vehicle.vin ? <bdi dir="ltr" className={styles.vin}>{vehicle.vin}</bdi> : null}</Row>
          <Row label="نوع المحرك">{vehicle.engineType ? ENGINE_LABELS[vehicle.engineType] : null}</Row>
          {(!vehicle.engineType || hasFuelGrade(vehicle.engineType)) && (
            <Row label="نوع الوقود">{vehicle.fuelGrade ? FUEL_LABELS[vehicle.fuelGrade] : null}</Row>
          )}
        </dl>
      </Card>

      <p className={styles.added}><CalendarDays size={16} aria-hidden="true" />أُضيفت في {formatDate(vehicle.addedAt)}</p>

      <DeleteDialog vehicle={vehicle} open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} />
    </div>
  );
}
