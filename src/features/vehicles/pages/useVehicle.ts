import { useEffect, useState } from 'react';
import { useAppDispatch } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { loadVehicle } from '../vehiclesSlice';
import type { VehicleDetails } from '../vehicles.types';

interface Loaded {
  vehicleId: string;
  vehicle: VehicleDetails | null;
  problem: ApiProblem | null;
}

/** Loads one vehicle for its page. `problem` is set when it cannot be shown; both are null while loading. */
export function useVehicle(vehicleId: string) {
  const dispatch = useAppDispatch();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let isCurrent = true;
    void dispatch(loadVehicle(vehicleId)).then((action) => {
      if (!isCurrent) return;
      setLoaded(loadVehicle.fulfilled.match(action)
        ? { vehicleId, vehicle: action.payload, problem: null }
        : { vehicleId, vehicle: null, problem: action.payload ?? null });
    });
    return () => { isCurrent = false; };
  }, [dispatch, vehicleId]);

  // A result for another vehicle (the id in the link changed) counts as still loading.
  const current = loaded?.vehicleId === vehicleId ? loaded : null;
  return { vehicle: current?.vehicle ?? null, problem: current?.problem ?? null };
}
