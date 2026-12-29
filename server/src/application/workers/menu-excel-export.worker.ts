import { parentPort, workerData } from 'worker_threads';
import { buildExcelBuffer, ExcelExportPayload } from '../helpers/excel-export.builder';

async function run(): Promise<void> {
  try {
    const buffer = await buildExcelBuffer(workerData as ExcelExportPayload);
    parentPort?.postMessage({ ok: true, buffer });
  } catch (error) {
    parentPort?.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

void run();
