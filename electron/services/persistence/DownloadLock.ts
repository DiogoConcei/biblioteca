export type LockOutcome<R> = { busy: true } | { busy: false; value: R };

class DownloadLock {
  private readonly inFlight = new Set<string>();
  private readonly queues = new Map<string, Promise<unknown>>();

  private key(dataPath: string, chapterId: number): string {
    return `${dataPath}::${chapterId}`;
  }

  acquire(dataPath: string, chapterIds: number[]): number[] {
    const acquired: number[] = [];

    for (const id of chapterIds) {
      const k = this.key(dataPath, id);
      if (this.inFlight.has(k)) continue;
      this.inFlight.add(k);
      acquired.push(id);
    }

    return acquired;
  }

  release(dataPath: string, chapterIds: number[]): void {
    for (const id of chapterIds) this.inFlight.delete(this.key(dataPath, id));
  }

  async runWithChapter<R>(
    dataPath: string,
    chapterId: number,
    fn: () => Promise<R>,
  ): Promise<LockOutcome<R>> {
    const [reserved] = this.acquire(dataPath, [chapterId]);
    if (reserved === undefined) return { busy: true };

    try {
      return { busy: false, value: await fn() };
    } finally {
      this.release(dataPath, [chapterId]);
    }
  }

  runExclusive<R>(dataPath: string, fn: () => Promise<R>): Promise<R> {
    const previous = this.queues.get(dataPath) ?? Promise.resolve();
    const next = previous.then(fn);
    this.queues.set(
      dataPath,
      next.catch(() => undefined),
    );
    return next;
  }
}

export default new DownloadLock();
