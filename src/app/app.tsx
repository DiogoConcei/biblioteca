import '@/shared/styles/base.scss';

import { HashRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';

import Layout from './layout/AppLayout/Layout';
import ErrorBoundary from '@/shared/providers/ErrorBoundary';
import Home from '@/features/hub/home/Home';
import SerieUpload from '@/features/upload/serieUpload/SerieUpload';
import ChapterUpload from '@/features/upload/chapterUpload/ChapterUpload';
import UploadChoice from '@/features/upload/components/UploadChoice/UploadChoice';
import SeriePage from '@/features/libraryBrowser/seriePage/SeriePage';
import EditSerie from '@/features/editSerieDashboard/editSerie/EditSerie';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import ViewerRoute from '@/features/viewer/viewerRoute';

// import ComicPage from '../features/comicview/comicPage/comicPage';
// import TieInPage from '../components/TieInPage/TieInPage';
// import Viewer from '../features/viewer/graphviewer/Viewer';
// import EditSerie from './pages/editSerie/EditSerie';
// import ErrorBoundary from '../shared/providers/ErrorBoundary';
// import BookViewer from '../features/viewer/bookviewer/bookViewer/BookViewer';
// import BookPage from './pages/bookPage/BookPage';

const App = () => {
  return (
    <ErrorBoundary>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route
              path="edit/serie/:serie_name/:literature_form"
              element={<EditSerie />}
            />{' '}
            <Route path="local-upload/serie" element={<SerieUpload />} />
            <Route path="local-upload/chapter" element={<ChapterUpload />} />
            <Route
              path={`${LiteratureForm.MANGA}/:serie_name/:serie_id`}
              element={<SeriePage literatureForm={LiteratureForm.MANGA} />}
            />
            <Route
              path={`${LiteratureForm.BOOK}/:serie_name/:serie_id`}
              element={<SeriePage literatureForm={LiteratureForm.BOOK} />}
            />
            <Route
              path={`${LiteratureForm.COMIC}/:serie_name/:serie_id`}
              element={<SeriePage literatureForm={LiteratureForm.COMIC} />}
            />
            {/* <Route path="TieIn/:tiein_name" element={<TieInPage />} /> */}
          </Route>
          <Route
            path=":serie_name/:serie_id/:chapter_name/:chapter_id/:page/:isRead"
            element={<ViewerRoute />}
          />
        </Routes>
        <UploadChoice />
      </HashRouter>
      <Toaster
        theme="dark"
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            background: '#13151b',
            color: '#fcf7f8',
            border: '1px solid rgba(137, 99, 186, 0.35)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          },
        }}
      />
    </ErrorBoundary>
  );
};

export default App;
