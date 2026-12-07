import fse from 'fs-extra';
import path from 'path';

import LibrarySystem from '../abstract/LibrarySystem.ts';
import storageManager from '../StorageManager.ts';
import FileManager from '../FileManager.ts';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { Literatures } from '../../types/electron-auxiliar.interfaces.ts';
import { TieIn } from '../../types/tieIn.interfaces.ts';

// Conjunto com os valores oficiais aceitos no enum
const VALID_FORMS = new Set<string>(Object.values(LiteratureForm));

// Mapa de variações antigas (sempre em minúsculo) -> padrão oficial do enum
const LEGACY_FORM_MAP: Record<string, LiteratureForm> = {
  manga: LiteratureForm.MANGA,
  mangas: LiteratureForm.MANGA,
  mangá: LiteratureForm.MANGA,
  mangás: LiteratureForm.MANGA,
  comic: LiteratureForm.COMIC,
  comics: LiteratureForm.COMIC,
  quadrinho: LiteratureForm.COMIC,
  quadrinhos: LiteratureForm.COMIC,
  hq: LiteratureForm.COMIC,
  hqs: LiteratureForm.COMIC,
  book: LiteratureForm.BOOK,
  books: LiteratureForm.BOOK,
  livro: LiteratureForm.BOOK,
  livros: LiteratureForm.BOOK,
  tiein: LiteratureForm.TIEIN,
  tieins: LiteratureForm.TIEIN,
  'tie-in': LiteratureForm.TIEIN,
  tie_in: LiteratureForm.TIEIN,
  none: LiteratureForm.NONE,
};

export type NormalizeReport = {
  total: number;
  migrated: number;
  unchanged: number;
  failed: string[];
  unknownValues: string[];
  dryRun: boolean;
};

export default class MigrationManager extends LibrarySystem {
  private readonly fileManager: FileManager = new FileManager();
  private readonly storageManager = storageManager;

  constructor() {
    super();
  }

  /**
   * Converte qualquer valor legado ou variação de texto para o padrão oficial do enum LiteratureForm.
   */
  private resolveLiteratureForm(rawValue: unknown, dataPath: string): LiteratureForm {
    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();

      // 1. Já está exatamente no padrão do enum (ex: 'Manga', 'Quadrinho', 'Book', 'TieIn', '')
      if (VALID_FORMS.has(trimmed)) {
        return trimmed as LiteratureForm;
      }

      // 2. Está no mapa de equivalências legadas (ex: 'Comics', 'mangas', 'Books')
      const lower = trimmed.toLowerCase();
      if (lower in LEGACY_FORM_MAP) {
        return LEGACY_FORM_MAP[lower];
      }
    }

    // 3. Fallback: tenta descobrir pelo nome da pasta onde o JSON está salvo
    try {
      return this.fileManager.foundLiteratureForm(dataPath);
    } catch {
      return LiteratureForm.NONE;
    }
  }

  /**
   * Percorre todas as séries e normaliza o campo `literatureForm`.
   * @param dryRun Se `true`, apenas simula e exibe o relatório sem gravar alterações no disco.
   */
  async normalizeType(dryRun = false): Promise<NormalizeReport> {
    const allSeries = await this.fileManager.getDataPaths();

    const report: NormalizeReport = {
      total: allSeries.length,
      migrated: 0,
      unchanged: 0,
      failed: [],
      unknownValues: [],
      dryRun,
    };

    for (const seriePath of allSeries) {
      try {
        const serieData = await this.storageManager.readSerieData<Literatures | TieIn>(
          seriePath,
        );

        if (!serieData) {
          console.error(`[normalizeType] Não foi possível ler: ${seriePath}`);
          report.failed.push(seriePath);
          continue;
        }

        const currentForm = serieData.literatureForm;

        // Registra valores desconhecidos para auditoria antes de corrigir
        if (
          typeof currentForm === 'string' &&
          !VALID_FORMS.has(currentForm.trim()) &&
          !(currentForm.trim().toLowerCase() in LEGACY_FORM_MAP) &&
          !report.unknownValues.includes(currentForm)
        ) {
          report.unknownValues.push(currentForm);
        }

        const normalizedForm = this.resolveLiteratureForm(currentForm, seriePath);

        // Se já está no padrão correto, não precisa regravar o arquivo
        if (currentForm === normalizedForm) {
          report.unchanged++;
          continue;
        }

        console.log(
          `[normalizeType] "${serieData.name}": "${currentForm}" -> "${normalizedForm}"`,
        );

        serieData.literatureForm = normalizedForm;

        // Garante que o dataPath interno bate com o caminho real no disco antes de salvar
        if (!serieData.dataPath) {
          serieData.dataPath = seriePath;
        }

        if (!dryRun) {
          const saved = await this.storageManager.writeData(serieData);
          if (!saved) {
            report.failed.push(seriePath);
            continue;
          }
        }

        report.migrated++;
      } catch (error) {
        console.error(`[normalizeType] Erro inesperado em ${seriePath}:`, error);
        report.failed.push(seriePath);
      }
    }

    return report;
  }
}

// (async () => {
//   console.log('Iniciando migração global de tipos...');
//   const migrationManager = new MigrationManager();

//   // Dica: rode primeiro com `true` (dryRun) para conferir no console o que será alterado.
//   // Quando estiver tudo certo, mude para `false` para gravar nos arquivos.
//   const report = await migrationManager.normalizeType(false);

//   console.log('Migração global finalizada!');
//   console.table(report);
// })();
