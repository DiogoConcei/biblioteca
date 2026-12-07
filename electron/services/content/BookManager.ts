import path from 'path';
import fse from 'fs-extra';

import FileManager from '../FileManager';
import StorageManagerInstance from '../StorageManager';
import CollectionManager from './CollectionManager';
import GraphSerie from '../abstract/GraphSerie';
import ImageManager from '../processing/ImageManager';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { Book, BookChapter } from '../../types/book.interfaces';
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
    const files = await this.findBookFiles(serie.oldPath);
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

    return this.mountEmptyBook(serie, id, chapters);
  }

  // O capítulo de um livro é o próprio arquivo: não há nada para extrair.
  protected async generateChapter(
    _serieName: string,
    chapter: BookChapter,
  ): Promise<void> {
    chapter.chapterPath = chapter.archivesPath;
    chapter.isDownloaded = 'downloaded';
  }

  private async findBookFiles(sourcePath: string): Promise<string[]> {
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
        lastChapterId: 1,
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
}
