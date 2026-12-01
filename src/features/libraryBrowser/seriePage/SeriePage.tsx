import { useParams } from 'react-router-dom';
import { LiteratureForm } from '@/shared/types/series.interfaces';
import { ViewMode } from '../../../../electron/types/electron-auxiliar.interfaces';
import { isViewMode, LAYOUTS } from '../constants/serieConstants';
import useSerie from '@/shared/hooks/useSerie';
import useSerieStore from '@/shared/store/useSerieStore';
import Loading from '@/shared/components/Loading/Loading';
import useCollection from '@/shared/hooks/useCollection';

export default function SeriePage({
  literatureForm,
}: {
  literatureForm: LiteratureForm;
}) {
  const { serie_name = '' } = useParams<{ serie_name: string }>();
  useSerie(serie_name, literatureForm);
  useCollection();

  const serie = useSerieStore((state) => state.serie);
  if (!serie || serie.name !== serie_name) return <Loading />;

  const mode = isViewMode(serie.metadata.viewMode)
    ? serie.metadata.viewMode
    : ViewMode.LIST;
  const Layout = LAYOUTS[mode];

  return <Layout serie={serie} />;
}
