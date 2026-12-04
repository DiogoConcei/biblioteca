import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { EpubView } from 'react-reader';

import { EpubViewerRef } from '@/shared/types/components.interfaces';
import Loading from '@/shared/components/Loading/Loading';
import { THEME_COLORS } from '../../constants/epub-constants';
import { EpubRendition, EpubViewerProps, TocItem } from '../../types/epub-types';
import { findChapterLabel } from '../../utils/viewer-utils';
import styles from './EpubViewer.module.scss';

const EpubViewer = forwardRef<EpubViewerRef, EpubViewerProps>(
  ({ url, lastCfi, settings, readingMode, onLocationChange, onTocLoaded }, ref) => {
    const renditionRef = useRef<EpubRendition | null>(null);
    const tocRef = useRef<TocItem[]>([]);
    const [isReady, setIsReady] = useState(false);
    const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
    const [initialLocationLoaded, setInitialLocationLoaded] = useState(false);

    useImperativeHandle(ref, () => ({
      nextPage: () => {
        void renditionRef.current?.next();
      },
      prevPage: () => {
        void renditionRef.current?.prev();
      },
      goToPage: (page: number) => {
        const rendition = renditionRef.current;
        if (rendition && rendition.book.locations.length > 0) {
          void rendition.display(rendition.book.locations.cfiFromLocation(page));
        }
      },
      goToLocation: (href: string) => {
        renditionRef.current?.display(href).catch((err) => {
          console.error('[EPUB] Erro ao navegar para localização:', href, err);
        });
      },
    }));

    // Baixa o EPUB e guarda como ArrayBuffer
    useEffect(() => {
      if (!url) return;

      let isMounted = true;
      setBuffer(null);
      setInitialLocationLoaded(false);
      setIsReady(false);

      fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error('Falha ao carregar EPUB');
          return response.arrayBuffer();
        })
        .then((data) => {
          if (isMounted) setBuffer(data);
        })
        .catch((err) => {
          console.error('Erro ao converter EPUB para buffer:', err);
        });

      return () => {
        isMounted = false;
      };
    }, [url]);

    // Isso aqui vai ficar uma store ou hook, ja é interessante começar a trabalhar nisso agora
    // Aplica tema, fonte e modo de leitura quando as configurações mudam
    useEffect(() => {
      const rendition = renditionRef.current;
      if (!rendition || !isReady) return;

      rendition.themes.fontSize(`${settings.fontSize}px`);
      rendition.themes.font(settings.fontFamily);
      rendition.spread(readingMode === 'single' ? 'none' : 'auto');

      const colors =
        THEME_COLORS[settings.theme as keyof typeof THEME_COLORS] ?? THEME_COLORS.dark;

      rendition.themes.register('custom', {
        body: {
          background: 'transparent !important',
          color: `${colors.text} !important`,
          padding: '40px 60px !important',
          'line-height': `${settings.lineHeight} !important`,
        },
        a: { color: `${colors.link} !important` },
        'img, figure': {
          'max-width': '100% !important',
          height: 'auto !important',
        },
      });
      rendition.themes.select('custom');
    }, [settings, isReady, readingMode]);

    // Utilitário
    // Avisa o BookViewer da posição atual (página, total, %, capítulo)
    const emitLocation = (rendition: EpubRendition, cfi: string) => {
      const { locations } = rendition.book;
      const start = rendition.currentLocation()?.start;

      // Locations ainda não geradas: progresso desconhecido
      if (!start || locations.total <= 0 || typeof start.location !== 'number') {
        onLocationChange(cfi, 0, 1, -1, '');
        return;
      }

      onLocationChange(
        cfi,
        Math.max(start.location - 1, 0),
        locations.total,
        Math.round(locations.percentageFromCfi(cfi) * 100),
        findChapterLabel(tocRef.current, start.href),
      );
    };

    // Utilitário
    // Abre o livro na última posição lida e depois gera as "locations"
    // (necessárias para calcular página/porcentagem)
    const initializeBook = async (rendition: EpubRendition) => {
      try {
        await rendition.book.ready;
        setIsReady(true);

        const target = lastCfi?.trim() || undefined;
        try {
          await rendition.display(target);
        } catch (err) {
          console.error('[EPUB] Falha ao abrir posição inicial:', err);
          if (target) await rendition.display(); // tenta o início do livro
        }
        setInitialLocationLoaded(true);

        if (rendition.book.spine.length > 0) {
          await rendition.book.locations.generate(1600);
        }

        const cfi = rendition.currentLocation()?.start?.cfi;
        if (cfi) emitLocation(rendition, cfi);
      } catch (err) {
        console.error('[EPUB] Erro ao inicializar livro:', err);
        setInitialLocationLoaded(true); // garante a saída do loading
      }
    };

    if (!buffer) {
      return (
        <div className={styles.loadingOverlay}>
          <Loading />
        </div>
      );
    }

    return (
      <div className={styles.container}>
        {!initialLocationLoaded && (
          <div
            className={styles.loadingOverlay}
            style={{ position: 'absolute', zIndex: 10, background: 'inherit' }}
          >
            <Loading />
          </div>
        )}
        <EpubView
          url={buffer}
          location={null}
          locationChanged={(cfi: string) => {
            if (renditionRef.current) emitLocation(renditionRef.current, cfi);
          }}
          getRendition={(rendition) => {
            const epubRendition = rendition as unknown as EpubRendition;
            renditionRef.current = epubRendition;
            void initializeBook(epubRendition);
          }}
          tocChanged={(toc) => {
            tocRef.current = toc;
            onTocLoaded(toc);
          }}
          epubOptions={{
            allowScriptedContent: false,
            spread: readingMode === 'single' ? 'none' : 'auto',
            flow: 'paginated',
          }}
        />
      </div>
    );
  },
);
EpubViewer.displayName = 'EpubViewer';
export default EpubViewer;
