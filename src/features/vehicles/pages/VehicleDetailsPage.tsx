import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Pencil, Tag, Trash2, Undo2, X } from 'lucide-react';
import { Banner, Button, Spinner, useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { generalNotice } from '../../../shared/http/problemNotice';
import { formatDate } from '../../../shared/utils/dates';
import { cancelSale, deleteVehicle, loadVehicle, markSold, newTransferCode } from '../vehiclesSlice';
import type { TransferCode } from '../vehicles.types';
import { makeAndModel, vehicleName } from '../vehicleDisplay';
import {
  CANCEL_SALE_BODY, MARK_SOLD_BODY, NEW_CODE_BODY, NEW_CODE_TITLE, SALE_CANCELLED, SALE_EXPIRED, SOLD_VIEW_ONLY,
  VEHICLE_DELETED, cancelSaleTitle, markSoldTitle, soldOn,
} from '../vehicleMessages';
import { BackLink } from '../components/BackLink';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { OneTimeCodeDialog } from '../components/OneTimeCodeDialog';
import { SoldBadge } from '../components/SoldBadge';
import { TransferCodeCard } from '../components/TransferCodeCard';
import { VehicleSummary } from '../components/VehicleSummary';
import { VehicleNotFound } from './VehicleNotFound';
import { useLoaded } from './useLoaded';
import styles from './vehiclePages.module.css';

type OpenDialog = 'delete' | 'markSold' | 'newCode' | 'cancelSale' | null;

/** FR-10 vehicle details, with the seller's side of FR-14 · VEHICLE_SCREENS §2.4, §2.7, §2.9 */
export function VehicleDetailsPage() {
  const { vehicleId = '' } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { value: vehicle, problem, reload } = useLoaded(vehicleId, async (id) => {
    const action = await dispatch(loadVehicle(id));
    return loadVehicle.fulfilled.match(action) ? { value: action.payload } : { problem: action.payload ?? null };
  });
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // The code is shown once, from the answer of mark-sold or new code (D-76); the server never returns it again.
  const [shownCode, setShownCode] = useState<TransferCode | null>(null);
  const [isExpiryClosed, setIsExpiryClosed] = useState(false);

  if (problem?.code === 'VehicleNotFound') {
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><VehicleNotFound /></div>;
  }
  if (problem) {
    const notice = generalNotice(problem);
    return <div className={`${styles.page} ${styles.details}`}><BackLink to="/vehicles">مركباتي</BackLink><Banner status={notice.tone}>{notice.text}</Banner></div>;
  }
  if (!vehicle) return <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;

  const name = vehicleName(vehicle);
  const isSold = vehicle.status === 'Sold';
  const closeDialog = () => setOpenDialog(null);

  /** Runs a sale action; on success shows the new code (when there is one) and reads the vehicle again. */
  async function runSaleAction(action: () => Promise<{ code: TransferCode | null } | { problem: ApiProblem | null }>) {
    const result = await action();
    if ('problem' in result) return result.problem;
    setOpenDialog(null);
    if (result.code) setShownCode(result.code);
    reload();
    return null;
  }

  const confirmMarkSold = () => runSaleAction(async () => {
    const action = await dispatch(markSold(vehicle.id));
    return markSold.fulfilled.match(action) ? { code: action.payload } : { problem: action.payload ?? null };
  });
  const confirmNewCode = () => runSaleAction(async () => {
    const action = await dispatch(newTransferCode(vehicle.id));
    return newTransferCode.fulfilled.match(action) ? { code: action.payload } : { problem: action.payload ?? null };
  });
  const confirmCancelSale = () => runSaleAction(async () => {
    const action = await dispatch(cancelSale(vehicle.id));
    if (!cancelSale.fulfilled.match(action)) return { problem: action.payload ?? null };
    showToast({ message: SALE_CANCELLED });
    return { code: null };
  });
  async function confirmDelete() {
    const action = await dispatch(deleteVehicle(vehicle!.id));
    // Already deleted in another tab also answers 204 (FR-12).
    if (!deleteVehicle.fulfilled.match(action)) return action.payload ?? null;
    showToast({ message: VEHICLE_DELETED });
    navigate('/vehicles');
    return null;
  }

  return (
    <div className={`${styles.page} ${styles.details}`}>
      <BackLink to="/vehicles">مركباتي</BackLink>
      <div className={styles.heading}>
        <div>
          <h1 className={`${styles.title} ${styles.titleLine}`}>{name}{isSold && <SoldBadge />}</h1>
          <p className={styles.subtitle}>{makeAndModel(vehicle)} · {vehicle.modelYear}</p>
        </div>
        <div className={styles.headerActions}>
          {!isSold && (
            <>
              <Button variant="secondary" icon={Pencil} onClick={() => navigate(`/vehicles/${vehicle.id}/edit`)}>تعديل</Button>
              <Button variant="secondary" icon={Tag} onClick={() => setOpenDialog('markSold')}>تم بيعها</Button>
            </>
          )}
          <Button variant="dangerOutline" icon={Trash2} onClick={() => setOpenDialog('delete')}>حذف</Button>
        </div>
      </div>

      {vehicle.transferCodeExpiredNotice && !isExpiryClosed && (
        <div className={styles.dismissible}>
          <Banner status="warning">{SALE_EXPIRED}</Banner>
          <button type="button" className={styles.closeButton} aria-label="إغلاق" onClick={() => setIsExpiryClosed(true)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {isSold && vehicle.markedSoldAt && (
        <div className={styles.notice}>
          <Tag size={20} className={styles.noticeIcon} aria-hidden="true" />
          <p className={styles.noticeText}>
            <b>{soldOn(formatDate(vehicle.markedSoldAt))}</b>
            <span>{SOLD_VIEW_ONLY}</span>
          </p>
          <Button variant="secondary" size="sm" icon={Undo2} onClick={() => setOpenDialog('cancelSale')}>إلغاء البيع</Button>
        </div>
      )}
      {isSold && vehicle.transferCodeExpiresAt && (
        <TransferCodeCard expiresAt={vehicle.transferCodeExpiresAt} onNewCode={() => setOpenDialog('newCode')} />
      )}

      <VehicleSummary vehicle={vehicle} viewOnly={isSold} />

      <p className={styles.added}><CalendarDays size={16} aria-hidden="true" />أُضيفت في {formatDate(vehicle.addedAt)}</p>

      <ConfirmDialog open={openDialog === 'delete'} title={`حذف ${name}؟`} confirmLabel="حذف" busyLabel="جارٍ الحذف"
        confirmVariant="danger" focus="cancel" run={confirmDelete} onClose={closeDialog}>
        ستختفي المركبة من قائمتك، ولا يمكن استرجاعها.
      </ConfirmDialog>
      <ConfirmDialog open={openDialog === 'markSold'} title={markSoldTitle(name)} confirmLabel="تم بيعها" busyLabel="جارٍ التعليم"
        confirmIcon={Tag} focus="cancel" run={confirmMarkSold} onClose={closeDialog}>
        {MARK_SOLD_BODY}
      </ConfirmDialog>
      <ConfirmDialog open={openDialog === 'newCode'} title={NEW_CODE_TITLE} confirmLabel="رمز جديد" busyLabel="جارٍ الإنشاء"
        focus="cancel" run={confirmNewCode} onClose={closeDialog}>
        {NEW_CODE_BODY}
      </ConfirmDialog>
      <ConfirmDialog open={openDialog === 'cancelSale'} title={cancelSaleTitle(name)} confirmLabel="إلغاء البيع" busyLabel="جارٍ الإلغاء"
        cancelLabel="رجوع" focus="confirm" run={confirmCancelSale} onClose={closeDialog}>
        {CANCEL_SALE_BODY}
      </ConfirmDialog>
      <OneTimeCodeDialog code={shownCode} vehicleName={name} onDone={() => setShownCode(null)} />
    </div>
  );
}
