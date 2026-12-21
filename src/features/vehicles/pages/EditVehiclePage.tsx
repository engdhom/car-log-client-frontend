import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Banner, Spinner, useToast } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { generalNotice } from '../../../shared/http/problemNotice';
import { loadVehicle, updateVehicle } from '../vehiclesSlice';
import { vehicleName } from '../vehicleDisplay';
import { VEHICLE_SOLD, VEHICLE_UPDATED } from '../vehicleMessages';
import { BackLink } from '../components/BackLink';
import { VehicleForm, type SaveVehicle } from '../components/VehicleForm';
import { valuesFromVehicle } from '../vehicleFormValues';
import { VehicleNotFound } from './VehicleNotFound';
import { useLoaded } from './useLoaded';
import styles from './vehiclePages.module.css';

/** FR-11: edit a vehicle · VEHICLE_SCREENS §2.5 */
export function EditVehiclePage() {
  const { vehicleId = '' } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { value: vehicle, problem } = useLoaded(vehicleId, async (id) => {
    const action = await dispatch(loadVehicle(id));
    return loadVehicle.fulfilled.match(action) ? { value: action.payload } : { problem: action.payload ?? null };
  });
  const initialValues = useMemo(() => (vehicle ? valuesFromVehicle(vehicle) : null), [vehicle]);
  const detailsPath = `/vehicles/${vehicleId}`;

  const save: SaveVehicle = async (input) => {
    const action = await dispatch(updateVehicle({ vehicleId, input }));
    if (updateVehicle.rejected.match(action)) return { problem: action.payload! };
    showToast({ message: VEHICLE_UPDATED });
    return { goTo: detailsPath };
  };

  if (problem?.code === 'VehicleNotFound') {
    return <div className={`${styles.page} ${styles.form}`}><BackLink to="/vehicles">مركباتي</BackLink><VehicleNotFound /></div>;
  }
  if (problem) {
    const notice = generalNotice(problem);
    return <div className={`${styles.page} ${styles.form}`}><BackLink to="/vehicles">مركباتي</BackLink><Banner status={notice.tone}>{notice.text}</Banner></div>;
  }
  if (!vehicle || !initialValues) return <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;

  return (
    <div className={`${styles.page} ${styles.form}`}>
      <BackLink to={detailsPath}>{vehicleName(vehicle)}</BackLink>
      <h1 className={styles.title}>تعديل المركبة</h1>
      {vehicle.status === 'Sold'
        ? <Banner status="danger">{VEHICLE_SOLD}</Banner>
        : (
          <VehicleForm
            initialValues={initialValues}
            save={save}
            onCancel={() => navigate(detailsPath)}
            requiresChange
            savedOdometerKm={vehicle.odometerKm}
          />
        )}
    </div>
  );
}
