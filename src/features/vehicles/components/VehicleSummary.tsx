import type { ReactNode } from 'react';
import { Card, PlateTag } from '@carlog/ui-package';
import type { SoldCopyDetails, VehicleDetails } from '../vehicles.types';
import {
  ENGINE_LABELS, FUEL_LABELS, colorName, formatOdometer, hasFuelGrade, makeName, modelName,
} from '../vehicleDisplay';
import { NOT_SPECIFIED } from '../vehicleMessages';
import { ColorChip } from './ColorChip';
import styles from './VehicleSummary.module.css';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      {children ? <dd>{children}</dd> : <dd className={styles.empty}>{NOT_SPECIFIED}</dd>}
    </div>
  );
}

/** The hero (plate, odometer) and the detail rows (FR-10). `viewOnly` reads as not editable: sold (FR-14). */
export function VehicleSummary({ vehicle, viewOnly = false }: { vehicle: VehicleDetails | SoldCopyDetails; viewOnly?: boolean }) {
  const color = colorName(vehicle);
  const cardClass = viewOnly ? styles.viewOnly : undefined;
  return (
    <>
      <Card padding="lg" className={`${styles.hero} ${cardClass ?? ''}`}>
        <PlateTag value={vehicle.plate} size="lg" />
        <div className={styles.odometer}>
          <span className={styles.odometerLabel}>العداد</span>
          {vehicle.odometerKm === null
            ? <span className={styles.odometerEmpty}>{NOT_SPECIFIED}</span>
            : <span className={styles.odometerValue}><bdi>{formatOdometer(vehicle.odometerKm)}</bdi> كم</span>}
        </div>
      </Card>

      <Card padding="lg" className={cardClass}>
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
    </>
  );
}
