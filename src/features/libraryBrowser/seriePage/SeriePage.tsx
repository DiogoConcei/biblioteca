import { useParams } from 'react-router-dom';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { ViewMode } from '@shared/types/serie-model.interfaces';
import { isViewMode, LAYOUTS } from '../constants/serieConstants';
import useSerie from '@/shared/hooks/useSerie';
import useSerieStore from '@/shared/store/useSerieStore';
import Loading from '@/shared/components/Loading/Loading';
import useCollection from '@/shared/hooks/useCollection';
import ErrorScreen from '@/shared/components/ErrorScreen/ErrorScreen';
import { useUIStore } from '@/shared/store/useUIStore';

export default function SeriePage({
  literatureForm,
}: {
  literatureForm: LiteratureForm;
}) {
  const { serie_name = '' } = useParams<{ serie_name: string }>();
  const error = useUIStore((s) => s.error);
  useSerie(serie_name, literatureForm);
  useCollection();

  const serie = useSerieStore((state) => state.serie);
  if (!serie || serie.name !== serie_name) return <Loading />;

  if (error) {
    return <ErrorScreen error={error} serieName={serie.name} />;
  }

  const mode: ViewMode = isViewMode(serie.metadata.viewMode)
    ? serie.metadata.viewMode
    : ViewMode.LIST;
  const Layout = LAYOUTS[mode];

  return <Layout serie={serie} />;
}
