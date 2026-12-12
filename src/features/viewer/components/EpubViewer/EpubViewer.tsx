import {
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { EpubView } from 'react-reader';

import { EpubViewerRef } from '@/shared/types/components.interfaces';
import Loading from '@/shared/components/Loading/Loading';
import { THEME_COLORS } from '../../constants/epub-constants';
import { EpubRendition, EpubViewerProps, TocItem } from '../../types/epub-types';
import { findChapterLabel, getAdapter, toEpubLocator } from '../../utils/viewer-utils';
import styles from './EpubViewer.module.scss';
import { Locator } from '@shared/types/serie-model.interfaces';
import { RelocatedCallback } from '../../types/reader-types';

// Adicione junto aos tipos no topo do arquivo
type RenditionWithHooks = EpubRendition & {
  hooks?: {
    content?: {
      register: (callback: (contents: { document: Document }) => void) => void;
    };
  };
};

const EpubViewer = forwardRef<EpubViewerRef, EpubViewerProps>(
  ({ url, lastCfi, settings, readingMode, onLocationChange, onTocLoaded }, ref) => {
    const renditionRef = useRef<EpubRendition | null>(null);
    const listenerRef = useRef<RelocatedCallback | null>(null);
    const tocRef = useRef<TocItem[]>([]);
    // Enquanto restaura a posição salva, relocações não são gravadas (não são leitura do usuário)
    const restoringRef = useRef(true);
    const [isReady, setIsReady] = useState(false);
    const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
    const [initialLocationLoaded, setInitialLocationLoaded] = useState(false);

    useImperativeHandle(ref, () =>
      getAdapter({
        next: () => {
          void renditionRef.current?.next();
        },
        prev: () => {
          void renditionRef.current?.prev();
        },
        goTo: (l: Locator | { kind: 'href'; href: string }) => {
          if (l.kind === 'cfi') {
            void renditionRef.current?.display(l.cfi);
          } else if (l.kind === 'href') {
            void renditionRef.current?.display(l.href);
          }
        },
        listenerRef,
      }),
    );
    useEffect(() => {
      return () => {
        renditionRef.current = null;
      };
    }, []);
    // Baixa o EPUB e guarda como ArrayBuffer
    useEffect(() => {
      if (!url) return;

      let isMounted = true;
      restoringRef.current = true;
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
    // Aplica tema, fonte e modo de leitura. Usada na abertura (antes do display)
    // e quando as configurações mudam.
    const applySettings = useCallback(
      (rendition: EpubRendition) => {
        rendition.themes.fontSize(`${settings.fontSize}px`);
        rendition.themes.font(settings.fontFamily);
        rendition.spread(readingMode === 'single' ? 'none' : 'auto');

        const colors =
          THEME_COLORS[settings.theme as keyof typeof THEME_COLORS] ?? THEME_COLORS.dark;

        rendition.themes.register('custom', {
          html: {
            margin: '0 !important',
            padding: '0 !important',
            height: '100% !important',
          },
          body: {
            background: 'transparent !important',
            color: `${colors.text} !important`,
            padding: '40px 60px !important',
            'line-height': `${settings.lineHeight} !important`,
          },
          // Sobrescreve o paddingLeft/paddingRight inline que o epub.js coloca na paginação
          'body.epub-cover-page': {
            padding: '0 !important',
            margin: '0 !important',
            height: '100% !important',
            overflow: 'hidden !important',
          },
          'body.epub-cover-page > *': {
            width: '100% !important',
            height: '100% !important',
            margin: '0 !important',
            padding: '0 !important',
          },
          'body.epub-cover-page img': {
            width: '100% !important',
            height: '100% !important',
            'max-width': 'none !important',
            'max-height': 'none !important',
            'object-fit': 'cover !important',
            display: 'block !important',
          },
          a: { color: `${colors.link} !important` },
          'body:not(.epub-cover-page) img, body:not(.epub-cover-page) figure': {
            'max-width': '100% !important',
            height: 'auto !important',
          },
        });

        rendition.themes.select('custom');
      },
      [settings, readingMode],
    );

    // Reaplica quando as configurações mudam (depois que o livro já abriu)
    useEffect(() => {
      const rendition = renditionRef.current;
      if (!rendition || !isReady) return;

      applySettings(rendition);
    }, [applySettings, isReady]);

    const emitLocation = (rendition: EpubRendition, cfi: string, persist = true) => {
      const { locations } = rendition.book;
      const start = rendition.currentLocation()?.start;

      if (!start || locations.total <= 0 || typeof start.location !== 'number') {
        return;
      }

      const locator = toEpubLocator(rendition.book.locations, cfi);

      if (persist) listenerRef.current?.(locator);

      onLocationChange(
        cfi,
        Math.max(start.location - 1, 0),
        locations.total,
        Math.round(locations.percentageFromCfi(cfi) * 100),
        findChapterLabel(tocRef.current, start.href),
      );
    };

    // (necessárias para calcular página/porcentagem)
    const initializeBook = async (rendition: EpubRendition) => {
      // Se o EpubView recriar o livro/rendition (ou desmontar) no meio,
      // esta inicialização fica velha e deve parar sem mexer em nada
      const isStale = () => renditionRef.current !== rendition;

      try {
        await rendition.book.ready;
        if (isStale()) return;

        (rendition as RenditionWithHooks).hooks?.content?.register((contents) => {
          const doc = contents.document;
          const body = doc?.body;
          if (!body) return;

          const hasText = (body.textContent ?? '').trim().length > 0;
          const svg = body.querySelector('svg');
          const img = body.querySelector('img');

          if (!hasText && (svg || img)) {
            let applying = false;

            const applyCoverCenter = () => {
              if (applying) return;
              applying = true;

              try {
                doc.documentElement.style.setProperty('margin', '0', 'important');
                doc.documentElement.style.setProperty('padding', '0', 'important');
                doc.documentElement.style.setProperty('height', '100%', 'important');

                body.style.setProperty('column-width', 'auto', 'important');
                body.style.setProperty('columns', 'auto', 'important');
                body.style.setProperty('margin', '0', 'important');
                body.style.setProperty('padding', '0', 'important');
                body.style.setProperty('width', '100%', 'important');
                body.style.setProperty('height', '100%', 'important');
                body.style.setProperty('display', 'flex', 'important');
                body.style.setProperty('align-items', 'center', 'important');
                body.style.setProperty('justify-content', 'center', 'important');
                body.style.setProperty('overflow', 'hidden', 'important');
              } finally {
                queueMicrotask(() => {
                  applying = false;
                });
              }
            };

            applyCoverCenter();

            const observer = new MutationObserver(() => applyCoverCenter());
            observer.observe(body, { attributes: true, attributeFilter: ['style'] });

            body.querySelectorAll('div, figure, p').forEach((el) => {
              const htmlEl = el as HTMLElement;
              htmlEl.style.setProperty('margin', '0', 'important');
              htmlEl.style.setProperty('padding', '0', 'important');
              htmlEl.style.setProperty('width', '100%', 'important');
              htmlEl.style.setProperty('height', '100%', 'important');
              htmlEl.style.setProperty('display', 'flex', 'important');
              htmlEl.style.setProperty('align-items', 'center', 'important');
              htmlEl.style.setProperty('justify-content', 'center', 'important');
            });

            if (svg) {
              svg.style.setProperty('width', '100%', 'important');
              svg.style.setProperty('height', '100%', 'important');
              svg.style.setProperty('display', 'block', 'important');
              svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
            }

            if (img) {
              img.style.setProperty('width', '100%', 'important');
              img.style.setProperty('height', '100%', 'important');
              img.style.setProperty('max-width', 'none', 'important');
              img.style.setProperty('max-height', 'none', 'important');
              img.style.setProperty('object-fit', 'cover', 'important');
              img.style.setProperty('display', 'block', 'important');
            }
          }
        });

        // Layout final (tema, fonte, spread) ANTES de abrir na posição salva,
        // para o epub.js calcular a página do CFI já com o layout definitivo
        applySettings(rendition);

        const target = lastCfi?.trim() || undefined;
        console.log('[EPUB] alvo (lastCfi):', target); // TEMP: diagnóstico
        try {
          await rendition.display(target);
        } catch (err) {
          console.error('[EPUB] Falha ao abrir posição inicial:', err);
          if (target) await rendition.display(); // tenta o início do livro
        }

        if (isStale()) return;
        // TEMP: diagnóstico
        console.log('[EPUB] após 1º display:', rendition.currentLocation()?.start?.cfi);

        // Só depois do display: o effect de configurações passa a valer
        setIsReady(true);

        if (rendition.book.spine.length > 0) {
          try {
            await rendition.book.locations.generate(1600);
          } catch (err) {
            // Livro destruído durante a geração: inicialização velha, descarta
            if (isStale()) return;
            throw err;
          }
        }

        if (isStale()) return;

        // Imagens e fontes terminam de carregar depois do 1º display, e o epub.js limita o
        // scroll inicial pela largura que o capítulo tinha naquele instante. Com o capítulo
        // estável, repete o display para cair no ponto certo (o loading ainda cobre a tela).
        if (target) {
          try {
            await rendition.display(target);
          } catch (err) {
            console.error('[EPUB] Falha ao reposicionar:', err);
          }
          if (isStale()) return;
          // TEMP: diagnóstico
          console.log(
            '[EPUB] após reposicionar:',
            rendition.currentLocation()?.start?.cfi,
          );
        }

        setInitialLocationLoaded(true);

        // Emissão inicial só atualiza a UI; não persiste (não é leitura do usuário)
        const cfi = rendition.currentLocation()?.start?.cfi;
        if (cfi) emitLocation(rendition, cfi, false);

        // As relocações geradas pela restauração chegam de forma assíncrona;
        // só depois delas o autosave passa a gravar
        setTimeout(() => {
          restoringRef.current = false;
        }, 500);
      } catch (err) {
        console.error('[EPUB] Erro ao inicializar livro:', err);
        restoringRef.current = false;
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
            if (renditionRef.current) {
              emitLocation(renditionRef.current, cfi, !restoringRef.current);
            }
          }}
          getRendition={(rendition) => {
            console.log('[EPUB] getRendition chamado'); // TEMP: diagnóstico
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
