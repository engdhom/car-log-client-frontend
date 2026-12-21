import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Card, EmptyState } from '@carlog/ui-package';

/** The same message whether the vehicle was deleted, is another user's or the link is wrong (FR-10 rule 7). */
export function VehicleNotFound() {
  return (
    <Card padding="lg">
      <EmptyState
        icon={SearchX}
        title="لم نجد هذه المركبة"
        description="ربما حُذفت، أو أن الرابط غير صحيح."
        action={<Link className="link" to="/vehicles">العودة إلى مركباتي</Link>}
      />
    </Card>
  );
}
