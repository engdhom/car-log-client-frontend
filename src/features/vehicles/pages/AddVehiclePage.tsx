import { useNavigate } from 'react-router-dom';
import { useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { addVehicle } from '../vehiclesSlice';
import { BackLink } from '../components/BackLink';
import { VehicleForm, type SaveVehicle } from '../components/VehicleForm';
import { EMPTY_VEHICLE_VALUES } from '../vehicleFormValues';
import { VEHICLE_ADDED } from '../vehicleMessages';
import styles from './vehiclePages.module.css';

const OUTCOME_TOASTS = {
  Created: VEHICLE_ADDED,
  SaleCancelled: 'أُلغي البيع، وعادت المركبة إليك',
  Transferred: 'تمت إضافة المركبة ببياناتها الكاملة',
};

/** FR-8: add a vehicle · VEHICLE_SCREENS §2.3 */
export function AddVehiclePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const save: SaveVehicle = async (input) => {
    const action = await dispatch(addVehicle(input));
    if (addVehicle.rejected.match(action)) return { problem: action.payload! };
    showToast({ message: OUTCOME_TOASTS[action.payload.outcome] });
    return { goTo: `/vehicles/${action.payload.vehicleId}` };
  };

  return (
    <div className={`${styles.page} ${styles.form}`}>
      <BackLink to="/vehicles">مركباتي</BackLink>
      <h1 className={styles.title}>إضافة مركبة</h1>
      <VehicleForm initialValues={EMPTY_VEHICLE_VALUES} save={save} onCancel={() => navigate('/vehicles')} />
    </div>
  );
}
