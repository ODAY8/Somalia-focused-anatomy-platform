import { Badge, SectionHeader } from '@/components/ui';
import type { AnatomicalSystemId, SupportedLocale } from '@/types';
import { AnatomyViewer } from '../components';

export interface AnatomyExplorerModuleProps {
  readonly initialSystemId?: AnatomicalSystemId | 'all';
  readonly locale?: SupportedLocale;
}

export function AnatomyExplorerModule({
  initialSystemId = 'all',
  locale = 'en',
}: AnatomyExplorerModuleProps) {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="3D Anatomy Engine"
        title="3D Human Anatomy Explorer"
        description="Interactive WebGL visualization foundation prepared for licensed GLB/glTF anatomical models, layer dissection, camera presets, and bilingual clinical inspection."
        badge={<Badge variant="info">Engine Foundation</Badge>}
      />

      <AnatomyViewer initialSystemId={initialSystemId} locale={locale} />
    </div>
  );
}
