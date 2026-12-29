import { Injectable, signal } from '@angular/core';

const RETRY_MS = 2_000;
const GIVE_UP_MS = 180_000;

/**
 * The hosted demo serves these pages from an always-on static site, but its free API server
 * sleeps when idle. The page opens at once, and API calls wait here until the server is up.
 */
@Injectable({ providedIn: 'root' })
export class ServerStatusService {
  /** Set while the first check runs. API calls wait for it. */
  pending: Promise<void> | null = null;

  /** True once the server has taken noticeably long to answer. */
  readonly waking = signal(false);

  check(): void {
    const timer = setTimeout(() => this.waking.set(true), 1_000);
    this.pending = this.waitUntilUp().then(() => {
      clearTimeout(timer);
      this.waking.set(false);
      this.pending = null;
    });
  }

  private async waitUntilUp(): Promise<void> {
    const start = Date.now();
    while (!(await isUp()) && Date.now() - start < GIVE_UP_MS) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}

async function isUp(): Promise<boolean> {
  try {
    const response = await fetch('/api/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(60_000),
    });
    // While the server starts, the host can answer with a page of its own.
    return response.ok && (await response.json()).status === 'ok';
  } catch {
    return false;
  }
}
