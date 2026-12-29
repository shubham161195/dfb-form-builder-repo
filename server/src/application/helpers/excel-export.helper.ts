import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'worker_threads';
import { buildExcelBuffer, ExcelExportPayload } from './excel-export.builder';

const DEFAULT_EXPORT_WORKER = 'menu-excel-export.worker.js';

function resolveWorkerPath(workerFile: string): string | null {
  const candidates = [
    path.join(__dirname, '..', 'workers', workerFile),
    path.join(process.cwd(), 'dist', 'application', 'workers', workerFile),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate)) ?? null;
}

/**
 * Generate an Excel workbook buffer, optionally offloading to a worker thread.
 *
 * @param payload
 * @param workerFile
 * @returns XLSX file buffer
 */
export async function generateExcelBuffer(
  payload: ExcelExportPayload,
  workerFile: string = DEFAULT_EXPORT_WORKER
): Promise<Buffer> {
  const workerPath = resolveWorkerPath(workerFile);

  if (!workerPath) {
    return buildExcelBuffer(payload);
  }

  return new Promise((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: payload });

    worker.once('message', (message: { ok: boolean; buffer?: Buffer; error?: string }) => {
      if (message.ok && message.buffer) {
        resolve(Buffer.from(message.buffer));
        return;
      }

      reject(new Error(message.error ?? 'Excel export worker failed'));
    });

    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Excel export worker exited with code ${code}`));
      }
    });
  });
}

/**
 * Build a timestamped Excel export filename with the given prefix.
 *
 * @param prefix
 * @returns download filename
 */
export function buildExportFilename(prefix: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${prefix}-${timestamp}.xlsx`;
}
