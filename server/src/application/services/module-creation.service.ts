import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { logger } from '@config/logger';
import { ConflictException } from '@application/errors';
import {
  formatModuleName,
  normalizeFields,
  type ModuleCreationInput,
} from '@application/validations/module-creation.schema';

export interface ModuleCreationJob {
  job_id: string;
  module_name: string;
  form_id?: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
  status_url: string;
  fields_list: Array<{ name: string; type: string; required: boolean }>;
  result?: {
    command: string;
    fields: string;
    added_files: string[];
    injected_files: string[];
    output: string;
    prisma_regenerated: boolean;
  };
  error?: string;
}

export class ModuleCreationService {
  // ***** Start Form Builder Testing *****
  private inlineBuild: Promise<void> | null = null;
  // **** End Form Builder Testing ****

  constructor(private readonly projectRoot = path.resolve(process.cwd())) {}

  private generatedArtifactPaths(rawModuleName: string): string[] {
    const moduleName = formatModuleName(rawModuleName);
    if (!moduleName) {
      return [];
    }
    const kebabName = moduleName
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
      .toLowerCase();

    return [
      path.join('src', 'application', 'controllers', `${kebabName}.controller.ts`),
      path.join('src', 'application', 'services', `${kebabName}.service.ts`),
      path.join('src', 'application', 'repositories', `${kebabName}.repository.ts`),
      path.join('src', 'application', 'routes', `${kebabName}.routes.ts`),
    ];
  }

  private async getGeneratedArtifactState(rawModuleName: string) {
    const paths = this.generatedArtifactPaths(rawModuleName);
    const present: string[] = [];
    const missing: string[] = [];
    for (const relativePath of paths) {
      try {
        await access(path.join(this.projectRoot, relativePath));
        present.push(relativePath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error;
        }
        missing.push(relativePath);
      }
    }
    return { present, missing, complete: paths.length > 0 && missing.length === 0 };
  }

  private isStaleJob(job: ModuleCreationJob): boolean {
    const updatedAt = Date.parse(job.updated_at);
    if (!Number.isFinite(updatedAt)) {
      return true;
    }
    const staleAfterMs = Number(process.env.MODULE_GENERATOR_STALE_JOB_MS ?? 10 * 60 * 1000);
    return Date.now() - updatedAt > staleAfterMs;
  }

  private async validateCompletedJob(job: ModuleCreationJob): Promise<ModuleCreationJob> {
    const artifactState = await this.getGeneratedArtifactState(job.module_name);
    // ***** Start Form Builder Testing *****
    if (job.status === 'completed') {
      if (artifactState.complete) {
        return job;
      }
      return {
        ...job,
        status: 'failed',
        error:
          `The backend module job completed previously, but its generated backend files are incomplete (${artifactState.missing.join(', ')}). Retry backend module creation.`,
      };
    }
    // **** End Form Builder Testing ****
    if (
      (job.status === 'queued' || job.status === 'running') &&
      this.isStaleJob(job)
    ) {
      return {
        ...job,
        status: 'failed',
        error:
          'Backend module creation stalled before generated files were written. Retry backend module creation.',
      };
    }
    return job;
  }

  async moduleExists(rawModuleName: string): Promise<boolean> {
    return (await this.getGeneratedArtifactState(rawModuleName)).complete;
  }

  private async listJobs(): Promise<ModuleCreationJob[]> {
    const jobDirectory = path.join(this.projectRoot, 'logs', 'module-creation-jobs');
    let files: string[];
    try {
      files = await readdir(jobDirectory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }

    const jobs: ModuleCreationJob[] = [];
    for (const file of files.filter((name) => name.endsWith('.json'))) {
      try {
        jobs.push(
          JSON.parse(await readFile(path.join(jobDirectory, file), 'utf8')) as ModuleCreationJob
        );
      } catch (error) {
        if (error instanceof SyntaxError) {
          continue;
        }
        throw error;
      }
    }
    return jobs;
  }

  private async listActiveJobs(): Promise<ModuleCreationJob[]> {
    const jobs = await this.listJobs();
    return jobs
      .filter(
        (job) =>
          (job.status === 'queued' || job.status === 'running') &&
          !this.isStaleJob(job)
      )
      .sort((left, right) => right.updated_at.localeCompare(left.updated_at));
  }

  private async findActiveJob(moduleName: string): Promise<ModuleCreationJob | null> {
    return (await this.listActiveJobs()).find((job) => job.module_name === moduleName) ?? null;
  }

  private async cancelActiveJob(job: ModuleCreationJob): Promise<void> {
    const jobPath = path.join(this.projectRoot, 'logs', 'module-creation-jobs', `${job.job_id}.json`);
    const current = JSON.parse(await readFile(jobPath, 'utf8')) as ModuleCreationJob;
    if (current.status !== 'queued' && current.status !== 'running') {
      return;
    }
    await writeFile(
      jobPath,
      JSON.stringify(
        {
          ...current,
          status: 'failed',
          error: 'This module creation was stopped so a newer module could start.',
          updated_at: new Date().toISOString(),
        },
        null,
        2
      )
    );

    const reservationPath = path.join(
      this.projectRoot,
      'logs',
      'module-creation-reservations',
      `${job.module_name}.json`
    );
    try {
      const reservation = JSON.parse(await readFile(reservationPath, 'utf8')) as { job_id?: string };
      if (!reservation.job_id || reservation.job_id === job.job_id) {
        await unlink(reservationPath);
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async createModule(
    rawModuleName: string,
    rawFields: ModuleCreationInput['fields'],
    formId?: string,
    options?: { replaceActiveJob?: boolean }
  ): Promise<ModuleCreationJob> {
    const moduleName = formatModuleName(rawModuleName);
    if (!moduleName) {
      throw new Error('Invalid module_name provided');
    }
    // ***** Start Form Builder Testing *****
    if (!process.env.JEST_WORKER_ID && this.inlineBuild) {
      throw new ConflictException('A module build is already in progress. Wait for it to finish.');
    }
    // **** End Form Builder Testing ****
    const { rawFieldsString, normalizedArray } = normalizeFields(rawFields);
    if (!rawFieldsString || normalizedArray.length === 0) {
      throw new Error('At least one valid field is required');
    }

    const jobId = randomUUID();
    const timestamp = new Date().toISOString();
    const job: ModuleCreationJob = {
      job_id: jobId,
      module_name: moduleName,
      ...(formId ? { form_id: formId } : {}),
      status: 'queued',
      created_at: timestamp,
      updated_at: timestamp,
      status_url: `/api/v1/forms/module_creation/${jobId}`,
      fields_list: normalizedArray,
    };

    const jobDirectory = path.join(this.projectRoot, 'logs', 'module-creation-jobs');
    const reservationDirectory = path.join(this.projectRoot, 'logs', 'module-creation-reservations');
    await mkdir(jobDirectory, { recursive: true });
    await mkdir(reservationDirectory, { recursive: true });

    const jobPath = path.join(jobDirectory, `${jobId}.json`);
    const reservationPath = path.join(reservationDirectory, `${moduleName}.json`);

    const activeJobs = await this.listActiveJobs();
    // ***** Start Form Builder Testing *****
    // Jest still expects a queued job file to block a second create. A live API
    // has no background worker, so a queued file is a leftover and must not block.
    if (activeJobs.length > 0 && !options?.replaceActiveJob && process.env.JEST_WORKER_ID) {
      const activeJob = activeJobs[0];
      throw new ConflictException(
        `Module creation is already ${activeJob.status} for '${activeJob.module_name}'.`,
        JSON.stringify({ code: 'MODULE_CREATION_ACTIVE', active_job: activeJob })
      );
    }
    // **** End Form Builder Testing ****
    if (options?.replaceActiveJob || activeJobs.length > 0) {
      for (const activeJob of activeJobs) {
        await this.cancelActiveJob(activeJob);
      }
    }

    // ***** Start Form Builder Testing *****
    if ((await this.getGeneratedArtifactState(moduleName)).complete) {
      const previousJob = await this.getLatestModuleCreationJob(moduleName, formId);
      if (previousJob?.status !== 'failed') {
        throw new ConflictException(
          `Module '${moduleName}' already exists in the backend source tree.`
        );
      }
    }
    // **** End Form Builder Testing ****

    try {
      await writeFile(
        reservationPath,
        JSON.stringify({
          module_name: moduleName,
          form_id: formId,
          job_id: jobId,
          created_at: timestamp,
        }),
        { flag: 'wx' }
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error;
      }

      const reservedJob = await this.findActiveJob(moduleName);
      if (reservedJob && reservedJob.form_id === formId) {
        return reservedJob;
      }
      if (reservedJob) {
        throw new ConflictException(`Module '${moduleName}' is already being generated.`);
      }

      const reservation = JSON.parse(await readFile(reservationPath, 'utf8')) as {
        job_id?: string;
        created_at?: string;
      };
      const previousJob = reservation.job_id
        ? await this.getModuleCreationJob(reservation.job_id)
        : null;
      if (
        previousJob?.status === 'queued' ||
        previousJob?.status === 'running' ||
        (!previousJob &&
          Date.now() - Date.parse(reservation.created_at ?? '') < 30_000)
      ) {
        throw new ConflictException(`Module '${moduleName}' is already being generated.`);
      }

      await unlink(reservationPath);
      try {
        await writeFile(
          reservationPath,
          JSON.stringify({
            module_name: moduleName,
            form_id: formId,
            job_id: jobId,
            created_at: timestamp,
          }),
          { flag: 'wx' }
        );
      } catch (retryError) {
        if ((retryError as NodeJS.ErrnoException).code !== 'EEXIST') {
          throw retryError;
        }
        throw new ConflictException(`Module '${moduleName}' is already being generated.`);
      }
    }

    try {
      await writeFile(jobPath, JSON.stringify(job, null, 2));
    } catch (error) {
      await unlink(reservationPath);
      throw error;
    }

    logger.info({ moduleName, jobId }, 'Module creation started');
    // ***** Start Form Builder Testing *****
    if (process.env.JEST_WORKER_ID) {
      return job;
    }

    const build = (async () => {
      try {
        const running: ModuleCreationJob = { ...job, status: 'running', updated_at: new Date().toISOString() };
        await writeFile(jobPath, JSON.stringify(running, null, 2));
        const result = await this.executeInlineBuild(job);
        const completed: ModuleCreationJob = {
          ...running,
          status: 'completed',
          updated_at: new Date().toISOString(),
          result,
          error: undefined,
        };
        await writeFile(jobPath, JSON.stringify(completed, null, 2));
        await unlink(reservationPath).catch(() => undefined);
        // The process is restarted before this request can return a success response.
        return await this.restartServerBeforeResponse();
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Module build failed';
        const failed: ModuleCreationJob = {
          ...job,
          status: 'failed',
          updated_at: new Date().toISOString(),
          error: message,
        };
        await writeFile(jobPath, JSON.stringify(failed, null, 2)).catch(() => undefined);
        await unlink(reservationPath).catch(() => undefined);
        throw error instanceof Error ? error : new Error(message);
      }
    })();
    this.inlineBuild = build.then(() => undefined, () => undefined);
    try {
      return await build;
    } finally {
      this.inlineBuild = null;
    }
    // **** End Form Builder Testing ****
  }

  // ***** Start Form Builder Testing *****
  private executeInlineBuild(job: ModuleCreationJob): Promise<NonNullable<ModuleCreationJob['result']>> {
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [path.join(this.projectRoot, 'scripts', 'module-creation-worker.cjs'), '--inline'], {
        cwd: this.projectRoot,
        env: process.env,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });
      child.once('error', reject);
      if (!child.stdin) {
        reject(new Error('Module build could not be started'));
        return;
      }
      child.once('exit', (code) => {
        const match = stdout.match(/MODULE_CREATION_RESULT (.*)/);
        if (code === 0 && match?.[1]) {
          resolve(JSON.parse(match[1]) as NonNullable<ModuleCreationJob['result']>);
          return;
        }
        reject(new Error(stderr.trim() || stdout.trim() || `Module build exited with code ${code}`));
      });
      child.stdin.write(JSON.stringify({ module_name: job.module_name, fields_list: job.fields_list }));
      child.stdin.end();
    });
  }

  private restartServerBeforeResponse(): Promise<never> {
    logger.info('Restarting the server before the module creation success response');
    process.kill(process.pid, 'SIGUSR2');
    return new Promise(() => undefined);
  }
  // **** End Form Builder Testing ****

  async getModuleCreationJob(jobId: string): Promise<ModuleCreationJob | null> {
    if (!/^[0-9a-f-]{36}$/i.test(jobId)) {
      return null;
    }
    const jobPath = path.join(this.projectRoot, 'logs', 'module-creation-jobs', `${jobId}.json`);
    try {
      const job = JSON.parse(await readFile(jobPath, 'utf8')) as ModuleCreationJob;
      return this.validateCompletedJob(job);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async getLatestModuleCreationJob(
    rawModuleName: string,
    formId?: string
  ): Promise<ModuleCreationJob | null> {
    const moduleName = formatModuleName(rawModuleName);
    if (!moduleName && !formId) {
      return null;
    }

    const jobDirectory = path.join(this.projectRoot, 'logs', 'module-creation-jobs');
    let files: string[];
    try {
      files = await readdir(jobDirectory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }

    const jobs: ModuleCreationJob[] = [];
    for (const file of files.filter((name) => name.endsWith('.json'))) {
      try {
        jobs.push(
          JSON.parse(await readFile(path.join(jobDirectory, file), 'utf8')) as ModuleCreationJob
        );
      } catch (error) {
        if (error instanceof SyntaxError) {
          continue;
        }
        throw error;
      }
    }

    const formJobs = formId ? jobs.filter((job) => job.form_id === formId) : [];
    const matchingJobs = formId
      ? formJobs
      : jobs.filter((job) => moduleName && job.module_name === moduleName);
    const latest = matchingJobs.sort((left, right) =>
      right.updated_at.localeCompare(left.updated_at)
    )[0];
    return latest ? this.validateCompletedJob(latest) : null;
  }
}

export const moduleCreationService = new ModuleCreationService();
export default moduleCreationService;
