import path from 'path';
import fse from 'fs-extra';

import FileManager from '../FileManager';
import StorageManagerInstance from '../StorageManager';
import CollectionManager from './CollectionManager';
import GraphSerie from '../abstract/GraphSerie';
import ImageManager from '../processing/ImageManager';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { Book, BookChapter } from '@shared/types/book.interfaces';
import { SerieForm } from '../../../src/shared/types/series.interfaces';
import ArchiveManager from '../processing/ArchiveManager';
import PdfManager from '../processing/PdfManager';

const BOOK_EXTENSION = /\.(pdf|epub)$/i;

export default class BookManager extends GraphSerie<Book, BookChapter> {
  protected archiveManager: ArchiveManager = new ArchiveManager();
  protected pdfManager: PdfManager = new PdfManager();
  protected readonly fileManager: FileManager = new FileManager();
  protected readonly storageManager = StorageManagerInstance;
  protected readonly collectionManager: CollectionManager = new CollectionManager();
  protected readonly imageManager: ImageManager = new ImageManager();

  async orderChapters(filesPath: string[]): Promise<string[]> {
    return [...filesPath].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
  }

  mountEmptyChapter(serieName: string, filePath: string): BookChapter {
    const name = path.basename(filePath, path.extname(filePath));

    return {
      id: 0,
      order: 1.0,
      chapterNumber: { label: '', value: 0 },
      serieName,
      name,
      coverImage: '',
      sanitizedName: this.fileManager.sanitizeFilename(name),
      archivesPath: filePath,
      chapterPath: filePath,
      createdAt: new Date().toISOString(),
      isRead: false,
      reading: null,
      isDownloaded: 'downloaded',
      page: { favoritePage: 0 },
    };
  }

  async postProcessChapters(chapter: BookChapter): Promise<BookChapter> {
    return chapter;
  }

  async processSerieData(serie: SerieForm): Promise<Book> {
    const found = await this.findBookFiles(serie.oldPath);
    const rank = new Map(serie.chapterOrder?.map((name, i) => [name, i]));
    const last = Number.MAX_SAFE_INTEGER;
    const files = [...found].sort(
      (a, b) =>
        (rank.get(path.basename(a)) ?? last) - (rank.get(path.basename(b)) ?? last),
    );

    const id = await this.consumeNextSerieId();

    const chapters = files.map((filePath, index) => {
      const position = index + 1;
      return {
        ...this.mountEmptyChapter(serie.name, filePath),
        id: position,
        order: position,
        chapterNumber: { label: String(position), value: position },
      };
    });

    await this.createChapterCovers(serie, chapters);

    return this.mountEmptyBook(serie, id, chapters);
  }

  protected async generateChapter(
    _serieName: string,
    chapter: BookChapter,
  ): Promise<void> {
    chapter.chapterPath = chapter.archivesPath;
    chapter.isDownloaded = 'downloaded';
  }

  public async findBookFiles(sourcePath: string): Promise<string[]> {
    const stats = await fse.stat(sourcePath);

    const candidates = stats.isFile()
      ? [sourcePath]
      : (await fse.readdir(sourcePath)).map((name) => path.join(sourcePath, name));

    const books = candidates.filter((file) => BOOK_EXTENSION.test(file));

    if (books.length === 0) {
      throw new Error(`Nenhum PDF ou EPUB encontrado em "${sourcePath}".`);
    }

    return this.orderChapters(books);
  }

  private async createChapterCovers(
    serie: SerieForm,
    chapters: BookChapter[],
  ): Promise<void> {
    for (const chapter of chapters) {
      chapter.coverImage = await this.resolveChapterCover(
        serie.name,
        serie.cover_path,
        chapter,
      );
    }
  }

  private async resolveChapterCover(
    serieName: string,
    fallbackCover: string,
    chapter: BookChapter,
  ): Promise<string> {
    const outputDir = path.join(this.showcaseImages, serieName, chapter.sanitizedName);

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const cover = await this.generateBookCover(chapter.archivesPath, outputDir);
        if (cover) return cover;
      } catch (e) {
        console.warn(`Capa de "${chapter.name}" falhou (tentativa ${attempt}):`, e);
      }
    }

    console.warn(`Sem capa para "${chapter.name}", usando a capa da série.`);
    return fallbackCover;
  }

  public async listBookPaths(sourcePath: string): Promise<string[]> {
    const names = await this.listBookFileNames(sourcePath);
    return names.map((name) => path.join(sourcePath, name));
  }

  async generateBookCover(filePath: string, outputDir: string): Promise<string> {
    if (path.extname(filePath).toLowerCase() === '.epub') {
      const cover = await this.extractEpubCover(filePath, outputDir);
      if (cover) return cover;
    }
    return this.imageManager.generateCover(filePath, outputDir);
  }

  private async extractEpubCover(filePath: string, outputDir: string): Promise<string> {
    try {
      await fse.ensureDir(outputDir);
      const images = await this.archiveManager.listImages(filePath);
      const entry = images.find((e) => /cover|capa/i.test(path.basename(e))) ?? images[0];
      if (!entry) return '';

      const [raw] = await this.archiveManager.extractEntries(
        filePath,
        [entry],
        outputDir,
      );
      if (!raw) return '';

      const normalized = await this.imageManager.normalizeCover(raw);
      await this.imageManager.clearChapter(outputDir);
      return normalized;
    } catch (e) {
      console.warn('Heurística de capa do EPUB falhou:', filePath, e);
      return '';
    }
  }

  private mountEmptyBook(serie: SerieForm, id: number, chapters: BookChapter[]): Book {
    const now = new Date().toISOString();
    const gallery = path.join(this.gallery, serie.name);

    return {
      id,
      name: serie.name,
      sanitizedName: serie.sanitizedName,
      archivesPath: path.join(this.userLibrary, serie.name),
      chaptersPath: serie.oldPath,
      dataPath: path.join(this.booksData, `${serie.name}.json`),
      serieGallery: gallery,
      coverGallery: path.join(gallery, 'covers'),
      pagesGallery: path.join(gallery, 'pages'),
      backgroundGallery: '',
      description: serie.description ?? '',
      backgroundImage: serie.backgroundImage ?? '',
      coverImage: serie.cover_path,
      genre: serie.genre,
      author: serie.author,
      language: serie.language,
      literatureForm: LiteratureForm.BOOK,
      totalChapters: chapters.length,
      chaptersRead: 0,
      readingData: {
        lastChapterId: 0,
        lastOpenedAt: '',
        lastOpenedChapterId: 0,
        lastReadAt: now,
      },
      chapters,
      metadata: {
        status: serie.readingStatus,
        collections: serie.collections,
        recommendedBy: '',
        originalOwner: '',
        lastDownload: 0,
        rating: 0,
        isFavorite: serie.collections.includes('Favoritos'),
        privacy: serie.privacy,
        autoBackup: serie.autoBackup,
        viewMode: serie.viewMode,
      },
      tags: serie.tags,
      comments: [],
      createdAt: now,
      deletedAt: '',
    };
  }

  private async hasValidCover(cover?: string): Promise<boolean> {
    if (!cover) return false;
    return this.imageManager.isImageHealthy(this.imageManager.decodeMediaUrl(cover));
  }

  // Gera as capas que faltam (ou estão corrompidas) de um livro; true se mudou algo
  public async fillMissingCovers(book: Book): Promise<boolean> {
    let changed = false;

    for (const chapter of book.chapters) {
      if (await this.hasValidCover(chapter.coverImage)) continue;

      const cover = await this.resolveChapterCover(book.name, book.coverImage, chapter);

      if (cover !== chapter.coverImage) {
        chapter.coverImage = cover;
        changed = true;
      }
    }

    return changed;
  }

  public async listBookFileNames(sourcePath: string): Promise<string[]> {
    const files = await this.findBookFiles(sourcePath);
    return files.map((file) => path.basename(file));
  }
}
