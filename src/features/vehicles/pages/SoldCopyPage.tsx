import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Tag, Trash2 } from 'lucide-react';
import { Banner, Button, Spinner, useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { generalNotice } from '../../../shared/http/problemNotice';
import { formatDate } from '../../../shared/utils/dates';
import { deleteSoldCopy, loadSoldCopy } from '../vehiclesSlice';
import { makeAndModel, vehicleName } from '../vehicleDisplay';
import { TAKEN_BY_NEW_OWNER, VEHICLE_DELETED, takenViewOnly } from '../vehicleMessages';
import { BackLink } from '../components/BackLink';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SoldBadge } from '../components/SoldBadge';
import { VehicleSummary } from '../components/VehicleSummary';
import { VehicleNotFound } from './VehicleNotFound';
import { useLoaded } from './useLoaded';
import styles from './vehiclePages.module.css';

/** FR-14: the seller's view-only copy after a new owner took the vehicle · VEHICLE_SCREENS §2.7 */
export function SoldCopyPage() {
  const { copyId = '' } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { value: copy, problem } = useLoaded(copyId, async (id) => {
    const action = await dispatch(loadSoldCopy(id));
    return loadSoldCopy.fulfilled.match(action) ? { value: action.payload } : { problem: action.payload ?? null };
  });
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  if (problem?.code === 'VehicleNotFound') {
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><VehicleNotFound /></div>;
  }
  if (problem) {
    const notice = generalNotice(problem);
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><Banner status={notice.tone}>{notice.text}</Banner></div>;
  }
  if (!copy) return <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;

  const name = vehicleName(copy);

  async function confirmDelete() {
    const action = await dispatch(deleteSoldCopy(copyId));
    if (!deleteSoldCopy.fulfilled.match(action)) return action.payload ?? null;
    showToast({ message: VEHICLE_DELETED });
    navigate('/vehicles');
    return null;
  }

  return (
    <div className={`${styles.page} ${styles.details}`}>
      <BackLink to="/vehicles">مركباتي</BackLink>
      <div className={styles.heading}>
        <div>
          <h1 className={`${styles.title} ${styles.titleLine}`}>{name}<SoldBadge /></h1>
          <p className={styles.subtitle}>{makeAndModel(copy)} · {copy.modelYear}</p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="dangerOutline" icon={Trash2} onClick={() => setIsDeleteOpen(true)}>حذف</Button>
        </div>
      </div>

      {copy.markedSoldAt && (
        <div className={styles.notice}>
          <Tag size={20} className={styles.noticeIcon} aria-hidden="true" />
          <p className={styles.noticeText}>
            <b>{TAKEN_BY_NEW_OWNER}</b>
            <span>{takenViewOnly(formatDate(copy.markedSoldAt))}</span>
          </p>
        </div>
      )}

      <VehicleSummary vehicle={copy} viewOnly />

      <ConfirmDialog open={isDeleteOpen} title={`حذف ${name}؟`} confirmLabel="حذف" busyLabel="جارٍ الحذف"
        confirmVariant="danger" focus="cancel" run={confirmDelete} onClose={() => setIsDeleteOpen(false)}>
        ستختفي المركبة من قائمتك، ولا يمكن استرجاعها.
      </ConfirmDialog>
    </div>
  );
}
