import { Badge } from '@/components/ui/badge';
import type { ContentCategory } from '@/types';

export function CategoryBadge({ category }: { category: ContentCategory }) {
  const tone = category === 'Prevenção ao suicídio' ? 'info' : category === 'Como acessar o SUS' ? 'highlight' : 'brand';
  return (
    <Badge tone={tone} className="self-start">
      {category}
    </Badge>
  );
}
