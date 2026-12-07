import { useParams } from 'react-router-dom';
import useChapter from '@/features/viewer/hooks/useChapter';
import Loading from '@/shared/components/Loading/Loading';
import ErrorScreen from '@/shared/components/ErrorScreen/ErrorScreen';
import { useUIStore } from '@/shared/store/useUIStore';

import GraphViewer from './graphViewer/graphViewer';
import EpubReader from './bookViewer/EpubReader';
import PdfReader from './bookViewer/PdfReader';

export default function ViewerRoute() {
  const { serie_name, serie_id, chapter_id } = useParams();
  const chapter = useChapter(
    decodeURIComponent(serie_name ?? ''),
    Number(serie_id),
    Number(chapter_id),
  );
  const error = useUIStore((state) => state.error);

  if (chapter.isLoading) return <Loading />;
  if (error) return <ErrorScreen error={error} serieName={chapter.serieName} />;

  if (chapter.type === 'book') return <EpubReader chapter={chapter} />;
  if (chapter.type === 'pdf') return <PdfReader chapter={chapter} />;

  return <GraphViewer chapter={chapter} />;
}
