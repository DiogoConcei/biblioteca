import path from 'path';
import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';
import fse from 'fs-extra';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import LibrarySystem from '../abstract/LibrarySystem.ts';
import FileManager from '../FileManager.ts';
import ArchiveManager from './ArchiveManager.ts';
import PdfManager from './PdfManager.ts';
import { ComicEdition } from '@shared/types/comic.interfaces.ts';
import { randomUUID } from 'crypto';
import { SuggestedCover } from '../../types/electron-auxiliar.interfaces.ts';

type CoverPlan = { chapters: number; pages: number[]; defaultPage: number };
type CoverGenerator = (file: string, outDir: string) => Promise<string>;
const COVER_PLANS: Partial<Record<LiteratureForm, CoverPlan | null>> = {
  [LiteratureForm.MANGA]: { chapters: 1, pages: [0, 1, 2], defaultPage: 1 },
  [LiteratureForm.COMIC]: { chapters: 4, pages: [0], defaultPage: 0 },
  [LiteratureForm.BOOK]: { chapters: 4, pages: [0], defaultPage: 0 },
  [LiteratureForm.NONE]: null,
};

export default class ImageManager extends LibrarySystem {
  private readonly fileManager: FileManager = new FileManager();
  private readonly archiveManager: ArchiveManager = new ArchiveManager();
  private readonly pdfManager: PdfManager = new PdfManager();

  public async getGallery(galleryPath: string): Promise<string[]> {
    const dirents = await fse.readdir(galleryPath, { withFileTypes: true });

    const imagePaths = dirents
      .filter((d) => d.isFile() && /\.(webp|jpeg|png|jpg)$/i.test(d.name))
      .map((d) => path.join(galleryPath, d.name));

    const mediaUrls = imagePaths.map((p) => this.getMediaUrl(p));

    return mediaUrls;
  }

  public async suggestCover(
    entries: string[],
    literatureForm: LiteratureForm,
    generate?: CoverGenerator,
  ): Promise<SuggestedCover[]> {
    const plan = COVER_PLANS[literatureForm];
    if (!plan) return [];

    const sources = [...entries]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .slice(0, plan.chapters);

    const sessionDir = path.join(this.coversTempDir, randomUUID());

    const perArchive = await Promise.all(
      sources.map((archive, i) =>
        this.coverCandidates(
          archive,
          path.join(sessionDir, String(i)),
          plan.pages,
          generate,
        ),
      ),
    );

    const list = perArchive.flat();
    const recommended = list.find((c) => c.page === plan.defaultPage) ?? list[0];
    return list.map((c) => ({ ...c, recommended: c === recommended }));
  }

  public async addToCoverGallery(
    coverGalleryPath: string,
    sourcePath: string,
  ): Promise<string> {
    const finalPath = await this.normalizeImage(sourcePath, coverGalleryPath);

    const mediaUrl = this.getMediaUrl(finalPath);

    return mediaUrl;
  }

  public async addToBackgroundGallery(
    backgroundGalleryPath: string,
    sourcePath: string,
  ): Promise<string> {
    if (backgroundGalleryPath.length === 0) backgroundGalleryPath = this.backgroundImages;

    const finalPath = await this.normalizeImage(sourcePath, backgroundGalleryPath);

    const mediaUrl = this.getMediaUrl(finalPath);

    return mediaUrl;
  }

  public async deleteCover(coverPath: string): Promise<void> {
    try {
      let finalPath = coverPath;
      if (coverPath.startsWith('lib-media://local/')) {
        const base64Part = coverPath.replace('lib-media://local/', '');
        finalPath = Buffer.from(base64Part, 'base64').toString('utf-8');
      }
      await fse.remove(finalPath);
    } catch (e) {
      console.error('Erro ao deletar capa física:', e);
      throw new Error('Falha em deletar a capa');
    }
  }

  public async normalizeImage(imagePath: string, finalPath: string): Promise<string> {
    const sanitizedPath = await this.fileManager.normalizeEncoding(imagePath);
    const normalizedPath = path.resolve(sanitizedPath);
    const parse = path.parse(imagePath);

    if (parse.ext === '.xml') {
      return imagePath;
    }

    if (parse.ext === '.webp' && parse.dir === this.showcaseImages) {
      return normalizedPath;
    }

    if (!(await this.isImage(normalizedPath))) {
      throw new Error(`Formato de imagem não suportado: ${normalizedPath}`);
    }

    let imageInstance: sharp.Sharp | null = null;

    try {
      sharp.cache(false);
      const destPath = this.fileManager.buildImagePath(finalPath, parse.name, '.webp');

      const dir = path.dirname(destPath);
      await fse.ensureDir(dir);

      const isShowcase = finalPath.includes('showcase images');

      if (await fse.pathExists(destPath)) {
        return destPath;
      }

      imageInstance = sharp(normalizedPath);

      if (!(await fse.pathExists(normalizedPath))) {
        throw new Error(`Arquivo de origem não existe: ${normalizedPath}`);
      }

      if (isShowcase) {
        imageInstance.resize(300, null, { withoutEnlargement: true });
      }

      await imageInstance.webp({ quality: 85 }).toFile(destPath);
      return destPath;
    } catch (e) {
      console.error(`Erro ao normalizar formato da imagem ${imagePath}:`, e);
      throw e;
    } finally {
      if (imageInstance) {
        imageInstance.destroy();
      }
    }
  }

  public async uploadBackground(imagePath: string | null): Promise<string | null> {
    if (!imagePath) return null;

    return await this.normalizeImage(imagePath, this.backgroundImages);
  }

  public async normalizeCover(coverPath: string): Promise<string> {
    const normalizedPath = path.resolve(coverPath);
    const parse = path.parse(normalizedPath);

    if (!(await this.isImage(normalizedPath))) {
      throw new Error(`Formato de imagem não suportado: ${normalizedPath}`);
    }

    if (parse.ext === '.webp') {
      return normalizedPath;
    }

    let imageInstance: sharp.Sharp | null = null;

    try {
      const finalPath = this.fileManager.buildImagePath(parse.dir, parse.name, '.webp');

      sharp.cache(false);
      imageInstance = sharp(coverPath);

      await imageInstance.webp({ quality: 85 }).toFile(finalPath);

      await fse.remove(coverPath);

      return finalPath;
    } catch (e) {
      console.error('Erro ao normalizar capa:', e);
      throw e;
    } finally {
      if (imageInstance) {
        imageInstance.destroy();
      }
    }
  }

  public getMediaUrl(absolutePath: string): string {
    if (!absolutePath) return '';
    if (absolutePath.startsWith('lib-media://') || absolutePath.startsWith('http')) {
      return absolutePath;
    }
    const encoded = Buffer.from(absolutePath, 'utf-8').toString('base64');
    return `lib-media://local/${encoded}`;
  }

  public async readFileAsDataUrl(rawPath: string): Promise<string> {
    try {
      let finalPath = rawPath;

      if (rawPath.startsWith('lib-media://local/')) {
        const base64Part = rawPath.replace('lib-media://local/', '');
        finalPath = Buffer.from(base64Part, 'base64').toString('utf-8');
      }

      const buffer = await fse.readFile(finalPath);
      const mimeType = (await this.getMime(finalPath)) || 'image/webp';
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    } catch (e) {
      console.error('Erro ao ler arquivo como Base64:', e);
      return '';
    }
  }

  public async normalizeChapter(dirPath: string): Promise<void> {
    try {
      const entries = await fse.readdir(dirPath, { withFileTypes: true });

      const dirs = entries
        .filter((e) => e.isDirectory())
        .map((e) => path.join(dirPath, e.name));

      for (const dir of dirs) {
        await this.archiveManager.fixComicDir(dir, dirPath);
      }

      const files = await fse.readdir(dirPath, { withFileTypes: true });
      await Promise.all(
        files.map(async (file) => {
          let filePath = path.join(dirPath, file.name);
          if (filePath.length > 240) {
            filePath = await this.fileManager.normalizePath(filePath);
          }

          if (await this.isImage(filePath)) {
            await this.normalizeImage(filePath, dirPath);
          }
        }),
      );

      await this.clearChapter(dirPath);
    } catch (e) {
      console.error(`Falha em normalizar diretorio: ${e}`);
      throw e;
    }
  }

  public async clearChapter(dirChapter: string): Promise<void> {
    try {
      const dirents = await fse.readdir(dirChapter, { withFileTypes: true });
      const imagePattern = /\.(jpeg|png|tiff|jpg)$/i;

      const imageFiles = dirents
        .filter((d) => d.isFile() && imagePattern.test(d.name))
        .map((d) => path.join(dirChapter, d.name));

      await Promise.all(
        imageFiles.map(async (file) => {
          try {
            await fse.remove(file);
          } catch (err) {
            console.error(`Falha ao limpar o arquivo ${file}:`, err);
          }
        }),
      );
    } catch (e) {
      console.error('Falha em limpar os arquivos do capítulo:', e);
    }
  }

  public async isImage(path: string): Promise<boolean> {
    try {
      const buffer = await fse.readFile(path);
      const type = await fileTypeFromBuffer(buffer);
      if (!type) return false;
      return [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/tiff',
        'image/gif',
      ].includes(type.mime);
    } catch {
      return false;
    }
  }

  public async generateCover(inputFile: string, outputPath: string): Promise<string> {
    if (!inputFile) return '';
    let resultCover: string = '';
    const ext = path.extname(inputFile).toLowerCase();

    try {
      if (ext === '.pdf') {
        resultCover = await this.pdfManager.extractCoverFromPdf(inputFile, outputPath);
      } else {
        try {
          resultCover = await this.archiveManager.extractCoverWith7zip(
            inputFile,
            outputPath,
          );

          if (!resultCover) {
            throw new Error('Nenhuma capa encontrada');
          }
        } catch (err) {
          console.warn('⚠️ Falha na extração principal:', err);

          await this.archiveManager.cleanupExtractedCover(outputPath);

          resultCover = await this.archiveManager.safeExtract(inputFile, outputPath);
        }
      }

      const normalized = await this.normalizeCover(resultCover);

      await this.clearChapter(outputPath);

      return normalized;
    } catch (e) {
      console.error('Falha em gerar capas: ', e);
      return '';
    }
  }

  public async getThumbnailUrl(originalPath: string): Promise<string> {
    if (!originalPath) return '';
    try {
      const parse = path.parse(originalPath);
      const thumbDir = path.join(this.showcaseImages, 'thumbnails');
      await fse.ensureDir(thumbDir);

      const thumbPath = path.join(thumbDir, `${parse.name}_thumb.webp`);

      if (!(await fse.pathExists(thumbPath))) {
        if (!(await fse.pathExists(originalPath))) {
          return this.getMediaUrl(originalPath);
        }
        await sharp(originalPath)
          .resize(300, null, { withoutEnlargement: true })
          .webp({ quality: 80, effort: 4 })
          .toFile(thumbPath);
      }

      return this.getMediaUrl(thumbPath);
    } catch (e) {
      console.error('Erro ao gerar thumbnail:', e);
      return this.getMediaUrl(originalPath);
    }
  }

  public async encodeComic(
    chapters: ComicEdition[],
    useProtocol = true,
  ): Promise<ComicEdition[]> {
    const encoded = await Promise.all(
      chapters.map(async (ch) => {
        if (!ch.coverImage) return ch;
        return {
          ...ch,
          coverImage: useProtocol
            ? this.getMediaUrl(ch.coverImage)
            : await this.readFileAsDataUrl(ch.coverImage),
        };
      }),
    );
    return encoded;
  }

  public async saveNewCover(coverPath: string): Promise<string> {
    const destPath = path.join(this.showcaseImages, path.basename(coverPath));
    return await this.normalizeImage(coverPath, destPath);
  }

  private isManaged(value: string): boolean {
    return !value || value.startsWith('lib-media://');
  }

  public async resolveCover(cover: string, oldCover: string, galleryPath: string) {
    if (cover === oldCover || this.isManaged(cover)) return cover;
    return this.addToCoverGallery(galleryPath, cover);
  }

  public async resolveBackground(bg: string, oldBg: string, galleryPath: string) {
    if (bg === oldBg || this.isManaged(bg)) return bg;
    return this.addToBackgroundGallery(galleryPath, bg);
  }

  public async getBackgroundGallery(galleryPath: string): Promise<string[]> {
    const dir = galleryPath || this.backgroundImages; // mesmo fallback do add
    if (!(await fse.pathExists(dir))) return [];
    return this.getGallery(dir);
  }

  public async isImageHealthy(filePath: string): Promise<boolean> {
    try {
      if (!(await fse.pathExists(filePath))) {
        return false;
      }

      if (!(await this.isImage(filePath))) {
        return false;
      }

      const metadata = await sharp(filePath).metadata();
      return Boolean(metadata.width && metadata.height);
    } catch {
      return false;
    }
  }

  private async getMime(filePath: string): Promise<string | null> {
    try {
      const buffer = await fse.readFile(filePath);
      const type = await fileTypeFromBuffer(buffer);

      if (type?.mime?.startsWith('image/')) {
        return type.mime;
      }

      return null;
    } catch {
      return null;
    }
  }

  public async applyFilters(
    filePath: string,
    options: {
      brightness?: number;
      contrast?: number;
      grayscale?: boolean;
      sharpness?: number;
    },
  ): Promise<Buffer> {
    try {
      let pipeline = sharp(filePath);

      if (options.brightness && options.brightness !== 1) {
        pipeline = pipeline.modulate({ brightness: options.brightness });
      }

      if (options.contrast && options.contrast !== 1) {
        const contrast = options.contrast;
        pipeline = pipeline.linear(contrast, -(0.5 * contrast) + 0.5);
      }

      if (options.grayscale) {
        pipeline = pipeline.grayscale();
      }

      if (options.sharpness && options.sharpness > 0) {
        pipeline = pipeline.sharpen(options.sharpness);
      }

      return await pipeline.webp({ quality: 90 }).toBuffer();
    } catch (e) {
      console.error(`Erro ao aplicar filtros na imagem ${filePath}:`, e);
      return await fse.readFile(filePath);
    }
  }

  public decodeMediaUrl(mediaUrl: string): string {
    if (!mediaUrl || !mediaUrl.startsWith('lib-media://local/')) {
      return mediaUrl;
    }
    const base64Part = mediaUrl.replace('lib-media://local/', '');
    return Buffer.from(base64Part, 'base64').toString('utf-8');
  }

  public async clearSuggestedCovers(): Promise<void> {
    await fse.remove(this.coversTempDir); // não falha se a pasta não existe
  }

  private get coversTempDir(): string {
    return path.join(this.dataStorage, 'temp', 'biblioteca-covers');
  }

  private async coverCandidates(
    archive: string,
    outDir: string,
    pages: number[],
    generate?: CoverGenerator,
  ): Promise<SuggestedCover[]> {
    await fse.ensureDir(outDir);
    const onlyFirst = pages.length === 1 && pages[0] === 0;

    if (!onlyFirst && path.extname(archive).toLowerCase() !== '.pdf') {
      try {
        const images = await this.archiveManager.listImages(archive);
        const picks = pages
          .map((page) => ({ page, entry: images[page] }))
          .filter((p) => p.entry); // página que não existe no arquivo some
        const extracted = await this.archiveManager.extractEntries(
          archive,
          picks.map((p) => p.entry),
          outDir,
        );

        const out: SuggestedCover[] = [];
        for (let i = 0; i < picks.length; i++) {
          const raw = extracted[i];
          if (!raw) continue;
          try {
            const normalized = await this.normalizeCover(raw);
            out.push(this.toSuggestion(archive, normalized, picks[i].page));
          } catch {
            // página ruim: segue com as outras
          }
        }
        if (out.length > 0) return out;
      } catch (e) {
        console.warn('Extração por página falhou, usando a capa padrão:', archive, e);
      }
    }

    const cover = await (
      generate ? generate(archive, outDir) : this.generateCover(archive, outDir)
    ).catch(() => '');

    return cover ? [this.toSuggestion(archive, cover, 0)] : [];
  }

  private toSuggestion(archive: string, coverPath: string, page: number): SuggestedCover {
    return {
      chapterName: path.basename(archive, path.extname(archive)),
      path: coverPath,
      url: this.getMediaUrl(coverPath),
      page,
    };
  }
}
