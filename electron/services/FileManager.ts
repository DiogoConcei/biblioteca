import fse from 'fs-extra';
import path from 'path';
import iconv from 'iconv-lite';
import pLimit from 'p-limit';
import { randomUUID, createHash } from 'crypto';

import LibrarySystem from './abstract/LibrarySystem';
import { LiteratureChapter, Literatures } from '@shared/types/serie-model.interfaces';
import { PathKind } from '../types/electron-auxiliar.interfaces';

import { ComicCategory } from '@shared/types/comic.interfaces';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { SerieEditForm } from '../../src/shared/types/series.interfaces';

export default class FileManager extends LibrarySystem {
  public async classifyPath(targetPath: string): Promise<PathKind> {
    if (!(await fse.pathExists(targetPath))) return 'invalid';

    const stat = await fse.stat(targetPath);
    if (stat.isFile()) return 'chapter';

    const entries = await fse.readdir(targetPath, { withFileTypes: true });

    return entries ? 'serie' : 'invalid';
  }

  async clearTempCovers() {
    const sessionDir = path.join(this.dataStorage, 'temp');

    await fse.remove(sessionDir);
  }

  public async searchChapters(archivesPath: string): Promise<[string[], number]> {
    const entries = await fse.readdir(archivesPath, { withFileTypes: true });
    const dirEntries = entries
      .filter((entry) => entry.isFile() && /\.(cbz|cbr|zip|rar|pdf)$/i.test(entry.name))
      .map((entry) => path.join(archivesPath, entry.name));

    if (dirEntries.length === 0) {
      return [[], 0];
    }

    return [dirEntries, dirEntries.length];
  }

  public async singleCountChapter(dir: string): Promise<number> {
    const rawExts = ['.cbz', '.cbr', '.zip', '.rar', '.pdf'];
    const extSet = new Set(
      rawExts.map((e) => (e.startsWith('.') ? e.toLowerCase() : `.${e.toLowerCase()}`)),
    );

    try {
      const entries = await fse.readdir(dir, { withFileTypes: true });
      if (!entries || entries.length === 0) return 0;

      let count = 0;
      for (const e of entries) {
        if (!e.isFile()) continue;
        const ext = path.extname(e.name).toLowerCase();
        if (extSet.has(ext)) count++;
      }

      return count;
    } catch (error) {
      console.error(`Erro ao contar capítulos no diretório ${dir}:`, error);
      return 0;
    }
  }

  public async countChapters(directories: string[]): Promise<number> {
    const concurrency = 8;
    const rawExts = ['.cbz', '.cbr', '.zip', '.rar', '.pdf'];
    const extSet = new Set(
      rawExts.map((e) => (e.startsWith('.') ? e.toLowerCase() : `.${e.toLowerCase()}`)),
    );

    const limit = pLimit(concurrency);

    const tasks = directories.map((dir) =>
      limit(async (): Promise<number> => {
        try {
          const entries = await fse.readdir(dir, { withFileTypes: true });
          if (entries.length === 0) return 0;

          let count = 0;
          for (const e of entries) {
            if (!e.isFile()) continue;
            const ext = path.extname(e.name).toLowerCase();
            if (extSet.has(ext)) count++;
          }
          return count;
        } catch (error) {
          console.error(`Erro ao contar capítulos no diretório ${dir}:`, error);
          return 0;
        }
      }),
    );

    const results = await Promise.all(tasks);
    return results.reduce((s, v) => s + v, 0);
  }

  public async localUpload(serieData: Literatures, oldPath: string): Promise<void> {
    try {
      if (!serieData.chapters) return;

      const stats = await fse.stat(oldPath);
      if (stats.isFile()) {
        await fse.ensureDir(serieData.archivesPath);
        const fileName = path.basename(oldPath);
        await fse.move(oldPath, path.join(serieData.archivesPath, fileName));
      } else {
        await fse.move(oldPath, serieData.archivesPath);
      }

      serieData.chapters = serieData.chapters.map((c: LiteratureChapter) => {
        const fileName = path.basename(c.archivesPath);
        const newArchivesPath = path.join(this.userLibrary, c.serieName, fileName);

        return {
          ...c,
          archivesPath: newArchivesPath,
          chapterPath:
            serieData.literatureForm === 'Book' ? newArchivesPath : c.chapterPath,
        };
      });
    } catch (error) {
      console.error(`Erro ao fazer upload do arquivo: ${error}`);
      throw error;
    }
  }

  public async searchDirectories(dirPath: string): Promise<string[]> {
    const entries = (await fse.readdir(dirPath, { withFileTypes: true })).filter((e) =>
      e.isDirectory(),
    );
    const dirPaths = entries.map((e) => path.join(dirPath, e.name));

    try {
      const directories: string[] = [];
      const subDirsArrays = await Promise.all(
        dirPaths.map((dir) => this.searchDirectories(dir)),
      );
      for (const dir of dirPaths) directories.push(dir);
      for (const subDirs of subDirsArrays) directories.push(...subDirs);
      return directories;
    } catch (e) {
      console.error('Falha em verificar todos os sub diretorios: ', e);
      return [];
    }
  }

  public async findFirstChapter(dir: string): Promise<string> {
    const entries = await fse.readdir(dir, { withFileTypes: true });

    const chapter = entries.find(
      (e) => e.isFile() && /\.(cbz|cbr|zip|rar|pdf)$/i.test(e.name),
    );

    if (!chapter) return '';

    const firstPath = path.join(dir, chapter?.name);

    return firstPath;
  }

  public async findPath(basePath: string, name: string): Promise<string> {
    const dirPaths = await fse.readdir(basePath, { withFileTypes: true });

    for (const dirent of dirPaths) {
      if (dirent.isDirectory()) {
        if (dirent.name === name) {
          return path.join(basePath, dirent.name);
        } else {
          const foundPath = await this.findPath(path.join(basePath, dirent.name), name);
          if (foundPath) {
            return foundPath;
          }
        }
      }
    }

    return '';
  }

  private transliterate(text: string): string {
    return text
      .normalize('NFD') // decompõe "ã" em "a" + "~"
      .replace(/[\u0300-\u036f]/g, '') // remove os diacríticos (acentos)
      .replace(/[øØ]/g, 'o') // casos que NFD não cobre
      .replace(/[æÆ]/g, 'ae')
      .replace(/[ðÐ]/g, 'd')
      .replace(/[þÞ]/g, 'th')
      .replace(/[ß]/g, 'ss');
  }

  public sanitizeFilename(fileName: string): string {
    return this.transliterate(fileName) // 👈 entra aqui primeiro
      .replaceAll(/\s+/g, '_')
      .replaceAll(/[^a-zA-Z0-9._-]/g, '_')
      .replaceAll(/_{2,}/g, '_')
      .replaceAll(/\.{2,}/g, '.')
      .replaceAll(/^-+|-+$/g, '')
      .replaceAll(/[. ]+$/g, '')
      .replaceAll('#', '')
      .replaceAll('.pdf', '')
      .trim();
  }
  public sanitizeDirName(dirName: string) {
    return this.sanitizeFilename(dirName).replaceAll('.', '_').trim();
  }

  public async ensurSourcePath(originalPath: string): Promise<string> {
    const max = 240;
    if (originalPath.length < max) {
      return originalPath;
    }

    const dir = path.dirname(originalPath);
    const ext = path.extname(originalPath);
    const shortName = `${randomUUID().slice(0, 8)}${ext}`;
    const safePath = path.join(dir, shortName);

    await fse.move(originalPath, safePath, { overwrite: true });

    return safePath;
  }

  public async safeRename(filePath: string) {
    const dirName = path.dirname(filePath);
    const entry = (await fse.readdir(dirName, { withFileTypes: true })).map((file) =>
      path.join(dirName, file.name),
    );

    await Promise.all(
      entry.map(async (file) => {
        if (await fse.existsSync(file)) {
          const parsed = path.parse(file);
          return this.sanitizeImageName(parsed.base).concat(parsed.ext);
        }
      }),
    );
  }

  public sanitizeImageName(name: string): string {
    return this.sanitizeFilename(name)
      .slice(0, 4)
      .concat(`_${randomUUID().slice(0, 3)}`);
  }

  public async normalizeEncoding(originalPath: string): Promise<string> {
    const dir = path.dirname(originalPath);
    const ext = path.extname(originalPath);
    const base = path.basename(originalPath, ext);

    let fixedName = base;

    const buffer = Buffer.from(base, 'binary');
    const utf8 = iconv.decode(buffer, 'latin1');

    if (utf8 && utf8 !== base) {
      fixedName = utf8;
    }

    fixedName = fixedName.normalize('NFKD');

    fixedName = fixedName.replace(/[\u0300-\u036f]/g, '');

    // fixedName = fixedName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');

    fixedName = fixedName.replace(/\s+/g, ' ').replace(/_+/g, '_').trim();

    if (fixedName === base) {
      return originalPath;
    }

    const newPath = path.join(dir, fixedName + ext);

    if (await fse.pathExists(newPath)) {
      return newPath;
    }

    await fse.move(originalPath, newPath, { overwrite: false });

    return newPath;
  }

  public buildImagePath(dirPath: string, originalName: string, ext = '.webp'): string {
    const resolvedDir = path.resolve(dirPath);

    // Padrão 1: "Nome.pdf-001" ou "Nome-001" → número no sufixo após hífen
    // Padrão 2: "P00003" → o nome inteiro É o número
    const suffixMatch = originalName.match(/[-](\d{2,6})$/);
    const fullNumberMatch = originalName.match(/^[A-Za-z]?(\d{3,6})$/);

    let pageNumber: string | null = null;
    let baseName: string;

    if (suffixMatch) {
      pageNumber = suffixMatch[1].padStart(4, '0');
      baseName = originalName.slice(0, suffixMatch.index); // remove o "-001" do final
    } else if (fullNumberMatch) {
      pageNumber = fullNumberMatch[1].padStart(4, '0');
      baseName = originalName; // mantém o nome inteiro, já é curto
    } else {
      pageNumber = null;
      baseName = originalName;
    }

    const safeBase = this.sanitizeFilename(baseName).slice(0, 8);
    const shortHash = randomUUID().slice(0, 6);

    const filename = pageNumber
      ? `${safeBase}_${pageNumber}-${shortHash}${ext}`
      : `${safeBase}_-${shortHash}${ext}`;

    return path.join(resolvedDir, filename);
  }
  private extractPageIndex(filename: string): string | null {
    const match = filename.match(/-(\d{3,4})(?=\.[^.]+$)/);
    return match ? match[1] : null;
  }

  public async normalizePath(filePath: string): Promise<string> {
    const safePath = await this.normalizeEncoding(filePath);

    const resolved = path.resolve(safePath);
    const parsed = path.parse(resolved);

    const safeName = this.sanitizeImageName(parsed.name);
    const index = this.extractPageIndex(parsed.base) ?? '000';
    const newName = `${index}_${safeName}`;

    const finalPath = path.join(parsed.dir, newName + parsed.ext);

    if (resolved === finalPath) {
      return finalPath;
    }

    if (!(await fse.pathExists(resolved))) {
      throw new Error(`Arquivo não existe após normalização: ${resolved}`);
    }

    if (await fse.pathExists(finalPath)) {
      return finalPath;
    }

    await fse.move(resolved, finalPath, { overwrite: false });

    return finalPath;
  }

  public async getDataPaths(): Promise<string[]> {
    try {
      const directories = [this.comicsData, this.mangasData, this.booksData];

      const contentArrays = await Promise.all(
        directories.map(async (dir) => {
          if (!(await fse.pathExists(dir))) return [];
          return (await fse.readdir(dir, { withFileTypes: true })).map((item) =>
            path.join(dir, item.name),
          );
        }),
      );

      return contentArrays.flat();
    } catch (e) {
      console.error(`Erro ao obter séries: ${e}`);
      throw e;
    }
  }

  private shortHash(s: string): string {
    return createHash('sha1').update(s).digest('hex').slice(0, 6);
  }

  public buildSerieDir(baseDir: string, serieName: string): string {
    const safe = this.sanitizeFilename(serieName).slice(0, 8);
    return path.join(path.resolve(baseDir), `${safe}_-${this.shortHash(serieName)}`);
  }

  public buildChapterPath(
    baseDir: string,
    serieName: string,
    chapterName: string,
  ): string {
    const safe = this.sanitizeFilename(chapterName).slice(0, 8);
    return path.join(
      this.buildSerieDir(baseDir, serieName),
      `${safe}_-${this.shortHash(chapterName)}`,
    );
  }

  // FileManager
  public buildChapterDir(chaptersPath: string, chapterName: string): string {
    const safe = this.sanitizeDirName(chapterName);
    return path.join(
      path.resolve(chaptersPath),
      `${safe}_-${this.shortHash(chapterName)}`,
    );
  }

  public async relocateSerieDirectories(
    oldData: Literatures,
    updated: SerieEditForm,
  ): Promise<void> {
    const newChaptersPath = path.join(
      this.imagesFolder,
      updated.literatureForm,
      updated.name,
    );
    const newArchivesPath = path.join(this.userLibrary, updated.name);
    const newSerieGallery = path.join(this.gallery, updated.name);

    if (!oldData.chapters) return;

    await Promise.all(
      oldData.chapters.map(async (chapter: LiteratureChapter, idx: number) => {
        if (!updated.chapters || !chapter.chapterPath) return;

        const oldChapterPath = chapter.chapterPath;
        const newChapterRoot = path.join(newChaptersPath, path.basename(oldChapterPath));
        updated.chapters[idx].chapterPath = newChapterRoot;

        try {
          if (await fse.pathExists(oldChapterPath)) {
            await fse.move(oldChapterPath, newChapterRoot); // sem overwrite
          }
        } catch (err: unknown) {
          if ((err as { code?: string }).code !== 'ENOENT') {
            console.warn(`Falha ao mover capítulo ${chapter.name}:`, err);
          }
        }
      }),
    );

    updated.archivesPath = newArchivesPath;
    updated.chaptersPath = newChaptersPath;
    updated.serieGallery = newSerieGallery;
    updated.coverGallery = path.join(newSerieGallery, 'covers');
    updated.pagesGallery = path.join(newSerieGallery, 'pages');
  }
  public async getAllFiles(dir: string): Promise<string[]> {
    const entries = await fse.readdir(dir, { withFileTypes: true });
    const files = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          return await this.getAllFiles(fullPath);
        } else {
          return fullPath;
        }
      }),
    );
    return files.flat();
  }

  public findFirstCoverFile(fileNames: string[]): string | null {
    const ignoredByExtension: string[] = [];

    if (!fileNames || fileNames.length === 0) {
      console.log('❌ fileNames está vazio ou undefined');
      return null;
    }

    const imageExtensionRegex = /\.(jpg|jpeg|png|gif|webp)$/i;

    const zerosOnlyCandidates: string[] = [];
    const zeroThenOneCandidates: string[] = [];
    const namedCoverCandidates: string[] = [];
    const fallbackCandidates: string[] = [];
    const allWithNumbers: { name: string; num: number }[] = [];

    const coverKeywords = [
      'cover',
      'front',
      'capa',
      'capa1',
      'page0001',
      'pg0001',
      '01a',
      '01',
      '01b',
      'preview',
    ];

    for (const name of fileNames) {
      if (!name) {
        console.log('🚨 Nome inválido detectado:', name);
        continue;
      }

      if (!imageExtensionRegex.test(name)) {
        ignoredByExtension.push(name);
        continue;
      }

      const baseName = name.replace(imageExtensionRegex, '').toLowerCase();

      if (coverKeywords.some((keyword) => baseName.includes(keyword))) {
        namedCoverCandidates.push(name);
      }

      const lastDigitsMatch = baseName.match(/(\d+)(?!.*\d)/);

      if (!lastDigitsMatch) {
        console.log('⚠️ Sem número no final:', name);
        continue;
      }

      const digits = lastDigitsMatch[1];
      const numericValue = parseInt(digits, 10);

      allWithNumbers.push({ name, num: numericValue });

      if (/^0+$/.test(digits)) {
        zerosOnlyCandidates.push(name);
      } else if (/^0*1$/.test(digits)) {
        zeroThenOneCandidates.push(name);
      } else if (/^0*2$/.test(digits) || /^0*3$/.test(digits)) {
        fallbackCandidates.push(name);
      }
    }

    if (zerosOnlyCandidates.length > 0) {
      return zerosOnlyCandidates[0];
    }

    if (zeroThenOneCandidates.length > 0) {
      return zeroThenOneCandidates[0];
    }

    if (namedCoverCandidates.length > 0) {
      return namedCoverCandidates[0];
    }

    if (fallbackCandidates.length > 0) {
      return fallbackCandidates[0];
    }

    if (allWithNumbers.length > 0) {
      const smallest = allWithNumbers.reduce((min, curr) =>
        curr.num < min.num ? curr : min,
      );

      return smallest.name;
    }

    if (ignoredByExtension.length > 0) {
      console.log('⛔ Arquivos ignorados por extensão:');
      ignoredByExtension.forEach((file, index) => {
        console.log(`   ${index + 1}. ${file}`);
      });
    }

    return null;
  }

  public sortPage(a: string, b: string): number {
    const getIndex = (p: string) => {
      const m = p.match(/-(\d+)\.\w+$/);
      return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
    };

    return getIndex(a) - getIndex(b);
  }

  public async searchImages(imagesPath: string): Promise<string[]> {
    const chapterDirents = await fse.readdir(imagesPath, {
      withFileTypes: true,
    });

    const imageFiles = chapterDirents
      .filter(
        (dirent) => dirent.isFile() && /\.(jpeg|png|webp|tiff|jpg)$/i.test(dirent.name),
      )
      .map((dirent) => path.join(imagesPath, dirent.name));

    if (imageFiles.length === 0) {
      throw new Error('Nenhuma imagem encontrada no capítulo.');
    }

    return imageFiles;
  }

  public async getDataPath(serieName: string): Promise<string> {
    const directories = [
      this.comicsData,
      this.mangasData,
      this.booksData,
      this.childSeriesData,
    ];

    try {
      const allPaths = (
        await Promise.all(
          directories.map(async (dir) => {
            if (!(await fse.pathExists(dir))) return [];
            const items = await fse.readdir(dir, { withFileTypes: true });
            return items.map((item) => path.join(dir, item.name));
          }),
        )
      ).flat();

      return allPaths.find((p) => path.basename(p, path.extname(p)) === serieName) || '';
    } catch (e) {
      console.error(`Erro ao obter série: ${e}`);
      throw e;
    }
  }

  public foundLiteratureForm(dataPath: string): LiteratureForm {
    try {
      const LiteratureForm = path.basename(path.dirname(dataPath));
      const normalizedForm = this.normalizeLiteratureForm(LiteratureForm);
      return normalizedForm;
    } catch (e) {
      console.error(`Falha em descobrir o tipo da serie: ${path.basename(dataPath)}`);
      throw e;
    }
  }

  private normalizeLiteratureForm(litForm: string): LiteratureForm {
    const normalized = litForm.toLowerCase().trim();

    switch (normalized) {
      case 'mangas':
      case 'manga':
        return LiteratureForm.MANGA;
      case 'comics':
      case 'comic':
        return LiteratureForm.COMIC;
      case 'books':
      case 'book':
        return LiteratureForm.BOOK;
      // case 'childseries':
      //   return LiteratureForm.CHILD_SERIES;
      default:
        throw new Error(`Tipo de literatura desconhecido: ${litForm}`);
    }
  }

  async removeChapterDir(target: string, root: string) {
    const resolved = path.resolve(target);
    const rel = path.relative(path.resolve(root), resolved);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Caminho fora da pasta de imagens: ${resolved}`);
    }
    await fse.remove(resolved);
  }

  public async moveChapter(from: string, to: string) {
    await fse.move(from, to);
  }

  extractComicInfo(fullPath: string): {
    readingIndex: number;
    partIndex: number;
    issueNumber: number;
    category: ComicCategory;
  } {
    const fileName = path.basename(fullPath);
    const norm = fileName
      .replace(/[_+.-]/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase();

    let readingIndex = 9999;
    const lead = norm.match(/^(\d{1,3})\b/);
    if (lead) readingIndex = parseInt(lead[1], 10);

    let partIndex = 0;
    const part = norm.match(/\b(\d{1,3})\s*de\s*(\d{1,3})\b/);
    if (part) partIndex = parseInt(part[1], 10);

    let issueNumber = 0;

    const hash = norm.match(/#\s*(\d+)/);
    if (hash) issueNumber = parseInt(hash[1], 10);

    if (!issueNumber) {
      const plain = norm.match(/\b(\d{2,4})\b/);
      if (plain) issueNumber = parseInt(plain[1], 10);
    }

    const volumeIssue = norm.match(/v\d+\s*(\d+)/);
    if (volumeIssue) issueNumber = parseInt(volumeIssue[1], 10);

    let category = ComicCategory.NORMAL;

    if (/(annual|one shot|edição especial|special)/i.test(norm)) {
      category = ComicCategory.SPECIAL;
    }

    if (/(sketch|esboç|guia|handbook)/i.test(norm)) {
      category = ComicCategory.EXTRA;
    }

    return {
      readingIndex,
      partIndex,
      issueNumber,
      category,
    };
  }

  extractSerieInfo(fileName: string): {
    volume: number;
    chapter: number;
  } {
    const regex =
      /Vol\.\s*(\d+)|Ch\.\s*(\d+(\.\d+)?)|Chapter\s*(\d+(\.\d+)?)|Capítulo\s*(\d+(\.\d+)?)/gi;
    const matches = [...fileName.matchAll(regex)];

    let volume = 0;
    let chapter = 0;

    matches.forEach((match) => {
      if (match[1]) {
        volume = parseInt(match[1], 10);
      }
      if (match[2] || match[4] || match[6]) {
        const chapterValue = match[2] || match[4] || match[6];
        const chapterNumber = parseFloat(chapterValue);
        chapter = chapterNumber;
      }
    });

    return { volume, chapter };
  }

  public pathName(p: string): string {
    return path.basename(p);
  }
}
