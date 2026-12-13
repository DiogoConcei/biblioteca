import BookManager from '../content/BookManager.ts';
import { Book } from '@shared/types/book.interfaces.ts';
import LibrarySystem from '../abstract/LibrarySystem.ts';
import FileManager from '../FileManager.ts';
import StorageManager from '../StorageManager.ts';
import fse from 'fs-extra';
import path from 'path';

export default class MigrationManager extends LibrarySystem {
  private readonly fileManager: FileManager = new FileManager();
  private readonly storageManager = StorageManager;
  private readonly bookManager = new BookManager();

  constructor() {
    super();
  }

  async migrateBookCovers(): Promise<{
    total: number;
    updated: number;
    failed: string[];
  }> {
    const files = (await fse.readdir(this.booksData)).filter((f) => f.endsWith('.json'));
    const report = { total: files.length, updated: 0, failed: [] as string[] };

    for (const file of files) {
      try {
        const book = (await this.storageManager.readSerieData(
          path.join(this.booksData, file),
        )) as Book | null;
        if (!book) continue;

        if (await this.bookManager.fillMissingCovers(book)) {
          await this.storageManager.writeData(book);
          report.updated += 1;
        }
      } catch (e) {
        console.error(`Falha em ${file}:`, e);
        report.failed.push(file);
      }
    }

    return report;
  }
}

// (async () => {
//   const manager = new MigrationManager();
//   console.log(await manager.migrateBookCovers());
// })();
