// "Show at planting" banner (PP1 unit 3): shown over the tank while the planting-day copy is drawn; the design is unchanged.
import { useEffect, useState } from 'preact/hooks';
import type { Store } from '../scene/store';
import type { Viewer } from '../render/viewer';
import { atPlantingOn, onAtPlanting, plantingInfo, setAtPlanting } from './logic/planting';

export function PlantingBar({ store, getViewer }: { store: Store; getViewer: () => Viewer | undefined }) {
  const [, bump] = useState(0);
  useEffect(() => onAtPlanting(() => bump(n => n + 1)), []);
  useEffect(() => () => { if (atPlantingOn()) setAtPlanting(store, getViewer(), false); }, []);
  if (!atPlantingOn()) return null;
  return (
    <div class="plantingbar" role="status" data-planting-bar>
      <span><b>Showing the tank at planting</b>{plantingInfo ? `: ${plantingInfo.kept} of ${plantingInfo.of} plants, small` : ''}. Your design is unchanged.</span>
      <button type="button" class="btn sm" data-planting-exit onClick={() => setAtPlanting(store, getViewer(), false)}>Back to grown in</button>
    </div>
  );
}
