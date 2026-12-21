import { Link } from 'react-router-dom';
import { Car, ChevronLeft, Tag } from 'lucide-react';
import { PlateTag } from '@carlog/ui-package';
import type { VehicleCard } from '../vehicles.types';
import { colorName, detailsPath, makeAndModel, vehicleName } from '../vehicleDisplay';
import { ColorChip } from './ColorChip';
import styles from './VehicleCardLink.module.css';

/** A vehicle card; the whole card links to the details (FR-9, VEHICLE_SCREENS §2.2). */
export function VehicleCardLink({ card }: { card: VehicleCard }) {
  const isSold = card.status === 'Sold';
  const color = colorName(card);
  return (
    <Link to={detailsPath(card)} className={isSold ? `${styles.card} ${styles.sold}` : styles.card}>
      <div className={styles.top}>
        <span className={styles.badge} aria-hidden="true"><Car size={22} /></span>
        <div className={styles.titles}>
          <span className={styles.name}>
            {vehicleName(card)}
            {isSold && <span className={styles.soldBadge}><Tag size={14} aria-hidden="true" />مبيعة</span>}
          </span>
          <span className={styles.sub}>{card.nickname ? `${makeAndModel(card)} · ${card.modelYear}` : card.modelYear}</span>
        </div>
        <ChevronLeft size={18} className={styles.chevron} aria-hidden="true" />
      </div>
      <div className={styles.bottom}>
        <PlateTag value={card.plate} size="sm" />
        {card.color && color && <ColorChip color={card.color} name={color} pill />}
      </div>
    </Link>
  );
}
