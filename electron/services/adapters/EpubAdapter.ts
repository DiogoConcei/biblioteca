import path from 'path';

import {
  MediaAdapter,
  MediaContent,
  ChapterResource,
} from '../../types/media.interfaces';
import LibrarySystem from '../abstract/LibrarySystem';
import ArchiveManager from '../processing/ArchiveManager';
import ImageManager from '../processing/ImageManager';

export default class EpubAdapter extends LibrarySystem implements MediaAdapter {
  private readonly archiveManager = new ArchiveManager();
  private readonly imageManager = new ImageManager();

  public async getPages(chapterPath: string): Promise<MediaContent> {
    try {
      console.log(`📖 EpubAdapter: Processando ${chapterPath}`);

      const containerXml = await this.archiveManager.readInternalFile(
        chapterPath,
        'META-INF/container.xml',
      );
      const opfPath = this.parseOpfPath(containerXml);

      if (!opfPath) {
        console.error('❌ EpubAdapter: container.xml não contém full-path para OPF');
        throw new Error('Não foi possível localizar o arquivo .opf no EPUB.');
      }

      console.log(`📖 EpubAdapter: OPF localizado em ${opfPath}`);

      const opfContent = await this.archiveManager.readInternalFile(chapterPath, opfPath);

      const opfDir = path.dirname(opfPath);

      const chapters = this.parseChapters(opfContent, opfDir, chapterPath);

      console.log(`✅ EpubAdapter: ${chapters.length} capítulos mapeados.`);

      return {
        type: 'book',
        resources: chapters,
        totalResources: chapters.length,
        originalPath: this.imageManager.getMediaUrl(chapterPath),
      };
    } catch (error) {
      console.error('❌ EpubAdapter Error:', error);
      return {
        type: 'book',
        resources: [],
        totalResources: 0,
        originalPath: this.imageManager.getMediaUrl(chapterPath),
      };
    }
  }

  public async getCover(seriesPath: string): Promise<string> {
    const outputDir = path.join(this.showcaseImages, 'epub_covers');
    return await this.archiveManager.extractCoverWith7zip(seriesPath, outputDir);
  }

  private parseOpfPath(xml: string): string | null {
    const match = xml.match(/full-path\s*=\s*["']([^"']+)["']/i);
    return match ? match[1] : null;
  }

  private parseChapters(
    opfContent: string,
    opfDir: string,
    epubPath: string,
  ): ChapterResource[] {
    const manifestItems: Record<string, string> = {};

    const itemMatches = opfContent.matchAll(/<item\s+([^>]+)>/gi);
    for (const match of itemMatches) {
      const attrs = match[1];
      const idMatch = attrs.match(/id\s*=\s*["']([^"']+)["']/i);
      const hrefMatch = attrs.match(/href\s*=\s*["']([^"']+)["']/i);

      if (idMatch && hrefMatch) {
        manifestItems[idMatch[1]] = hrefMatch[1];
      }
    }

    const chapters: ChapterResource[] = [];
    const itemrefMatches = opfContent.matchAll(/<itemref\s+([^>]+)>/gi);
    let count = 1;

    for (const match of itemrefMatches) {
      const attrs = match[1];
      const idrefMatch = attrs.match(/idref\s*=\s*["']([^"']+)["']/i);

      if (idrefMatch) {
        const idref = idrefMatch[1];
        let href = manifestItems[idref];

        if (href) {
          href = href.split('#')[0];

          if (href.match(/\.(xhtml|html|xml)$/i)) {
            let fullInternalPath = opfDir === '.' ? href : `${opfDir}/${href}`;
            fullInternalPath = path.normalize(fullInternalPath).replace(/\\/g, '/');

            if (
              !chapters.find((c) =>
                c.path.includes(Buffer.from(fullInternalPath).toString('base64')),
              )
            ) {
              chapters.push({
                id: String(count++),
                label: `Página ${chapters.length + 1}`,
                path: this.getInternalUrl(epubPath, fullInternalPath),
              });
            }
          }
        }
      }
    }

    return chapters;
  }

  private getInternalUrl(epubPath: string, internalPath: string): string {
    const encodedEpub = Buffer.from(epubPath).toString('base64');
    return `lib-media://archive/${encodedEpub}/${internalPath}`;
  }
}
