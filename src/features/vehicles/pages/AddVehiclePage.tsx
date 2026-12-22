import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { addVehicle } from '../vehiclesSlice';
import type { AddVehicleResult, VehicleInput } from '../vehicles.types';
import { BackLink } from '../components/BackLink';
import { TransferCodeDialog } from '../components/TransferCodeDialog';
import { VehicleForm, type SaveResult, type SaveVehicle } from '../components/VehicleForm';
import { EMPTY_VEHICLE_VALUES } from '../vehicleFormValues';
import { cleanText } from '../vehicleValidation';
import { SALE_CANCELLED_BY_READD, VEHICLE_ADDED, VEHICLE_TRANSFERRED } from '../vehicleMessages';
import styles from './vehiclePages.module.css';

const OUTCOME_TOASTS: Record<AddVehicleResult['outcome'], string> = {
  Created: VEHICLE_ADDED,
  // The user's own sold vehicle came back (D-66).
  SaleCancelled: SALE_CANCELLED_BY_READD,
  Transferred: VEHICLE_TRANSFERRED,
};

/** The form waits on this while the transfer code step is open. */
interface PendingTransfer {
  input: VehicleInput;
  finish: (result: SaveResult) => void;
}

/** FR-8: add a vehicle, with the new owner's step of FR-14 · VEHICLE_SCREENS §2.3, §2.8 */
export function AddVehiclePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [pendingTransfer, setPendingTransfer] = useState<PendingTransfer | null>(null);

  function succeeded(result: AddVehicleResult): SaveResult {
    showToast({ message: OUTCOME_TOASTS[result.outcome] });
    return { goTo: `/vehicles/${result.vehicleId}` };
  }

  const save: SaveVehicle = async (input) => {
    const action = await dispatch(addVehicle(input));
    if (addVehicle.fulfilled.match(action)) return succeeded(action.payload);
    // The plate is marked sold in another account: the save waits for the transfer code (FR-14).
    if (action.payload?.code === 'TransferCodeRequired') {
      return new Promise<SaveResult>((finish) => setPendingTransfer({ input, finish }));
    }
    return { problem: action.payload! };
  };

  async function submitTransfer(transferCode: string, nickname: string): Promise<ApiProblem | null> {
    if (!pendingTransfer) return null;
    const input = { ...pendingTransfer.input, nickname: cleanText(nickname), transferCode };
    const action = await dispatch(addVehicle(input));
    if (!addVehicle.fulfilled.match(action)) return action.payload!;
    pendingTransfer.finish(succeeded(action.payload));
    setPendingTransfer(null);
    return null;
  }

  function closeTransfer(formProblem: ApiProblem | null) {
    pendingTransfer?.finish(formProblem ? { problem: formProblem } : { stay: true });
    setPendingTransfer(null);
  }

  return (
    <div className={`${styles.page} ${styles.form}`}>
      <BackLink to="/vehicles">مركباتي</BackLink>
      <h1 className={styles.title}>إضافة مركبة</h1>
      <VehicleForm initialValues={EMPTY_VEHICLE_VALUES} save={save} onCancel={() => navigate('/vehicles')} sendsPlateFirst />
      <TransferCodeDialog open={pendingTransfer !== null} initialNickname={pendingTransfer?.input.nickname ?? ''}
        submit={submitTransfer} onClose={closeTransfer} />
    </div>
  );
}
