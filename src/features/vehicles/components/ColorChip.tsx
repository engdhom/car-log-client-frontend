import type { VehicleColor } from '../vehicles.types';
import { COLOR_SWATCHES } from '../vehicleDisplay';
import styles from './ColorChip.module.css';

/** Swatch + colour name (VEHICLE_SCREENS §2.2, §2.4). `pill` for cards. */
export function ColorChip({ color, name, pill = false }: { color: VehicleColor; name: string; pill?: boolean }) {
  return (
    <span className={pill ? `${styles.chip} ${styles.pill}` : styles.chip}>
      <span className={styles.swatch} style={{ background: COLOR_SWATCHES[color] }} aria-hidden="true" />
      {name}
    </span>
  );
}
