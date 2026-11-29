import type { ProductId } from '@/config/site'
import AtlasPreview from './AtlasPreview'
import InletPreview from './InletPreview'
import RelayPreview from './RelayPreview'

const views = { relay: RelayPreview, atlas: AtlasPreview, inlet: InletPreview }

export function ProductPreview({ id, active = true }: { id: ProductId; active?: boolean }) {
  const View = views[id]
  return <View active={active} />
}
