import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import ejs from 'ejs';
import {
  formatModuleName,
  normalizeFields,
  moduleCreationSchema,
  moduleCreationStatusSchema,
} from '@application/validations/module-creation.schema';
import { ModuleCreationService } from '@services/module-creation.service';

jest.mock('@config/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('Module Creation Helpers & Service', () => {
  describe('CRUD generation templates', () => {
    it.each([
      'approval-handler.ejs.t',
      'pending-storage.ejs.t',
    ])('compiles %s as valid EJS', async (templateName) => {
      const templatePath = path.resolve(process.cwd(), '_templates', 'crud', 'new', templateName);
      const source = (await readFile(templatePath, 'utf8')).replace(
        /^---\r?\n[\s\S]*?\r?\n---\r?\n/,
        ''
      );

      expect(() => ejs.compile(source, { filename: templatePath })).not.toThrow();
      expect(source.replace(/<%[\s\S]*?%>/g, '')).toContain(
        'function isMissingRequiredValue(value: unknown): boolean {'
      );
    });
  });

  describe('formatModuleName', () => {
    it('converts spaced strings to camelCase', () => {
      expect(formatModuleName('Employee Management')).toBe('employeeManagement');
    });

    it('converts PascalCase strings to camelCase', () => {
      expect(formatModuleName('EmployeManagement')).toBe('employeManagement');
    });

    it('converts kebab-case strings to camelCase', () => {
      expect(formatModuleName('employee-management')).toBe('employeeManagement');
    });

    it('converts snake_case strings to camelCase', () => {
      expect(formatModuleName('employee_management')).toBe('employeeManagement');
    });

    it('preserves valid camelCase strings', () => {
      expect(formatModuleName('employeeManagement')).toBe('employeeManagement');
    });
  });

  describe('normalizeFields', () => {
    it('normalizes array of field objects', () => {
      const input = [
        { name: 'empName', type: 'string', required: true },
        { name: 'empAge', type: 'number', required: true },
      ];
      const result = normalizeFields(input);
      expect(result.rawFieldsString).toBe('empName:string,empAge:number');
      expect(result.normalizedArray).toEqual(input);
    });

    it('normalizes array of strings', () => {
      const input = ['empName:string', 'empEmail:string'];
      const result = normalizeFields(input);
      expect(result.rawFieldsString).toBe('empName:string,empEmail:string');
      expect(result.normalizedArray).toEqual([
        { name: 'empName', type: 'string', required: true },
        { name: 'empEmail', type: 'string', required: true },
      ]);
    });

    it('normalizes comma-separated string', () => {
      const input = 'empName:string,empEmail:string';
      const result = normalizeFields(input);
      expect(result.rawFieldsString).toBe('empName:string,empEmail:string');
    });
  });

  describe('moduleCreationSchema', () => {
    it('validates valid input payload', () => {
      const valid = {
        body: {
          module_name: 'Employee Management',
          fields: [
            { name: 'empName', type: 'string' },
            { name: 'empEmail', type: 'string' },
          ],
        },
      };
      const parsed = moduleCreationSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('preserves optional field requirements from form configuration', () => {
      const parsed = moduleCreationSchema.safeParse({
        body: {
          module_name: 'Employee Management',
          fields: [{ name: 'profile_photo', type: 'string', required: false }],
        },
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(normalizeFields(parsed.data.body.fields).normalizedArray).toEqual([
          { name: 'profile_photo', type: 'string', required: false },
        ]);
      }
    });

    it('rejects payload with empty fields', () => {
      const invalid = {
        body: {
          module_name: 'Employee Management',
          fields: [],
        },
      };
      const parsed = moduleCreationSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });

    it('accepts a status lookup by form ID or module name', () => {
      expect(moduleCreationStatusSchema.safeParse({ query: { form_id: 'form-1' } }).success).toBe(true);
      expect(moduleCreationStatusSchema.safeParse({ query: { module_name: 'Employee Management' } }).success).toBe(true);
      expect(moduleCreationStatusSchema.safeParse({ query: {} }).success).toBe(false);
    });
  });

  describe('ModuleCreationService', () => {
    let projectRoot: string;
    let service: ModuleCreationService;

    beforeEach(async () => {
      projectRoot = await mkdtemp(path.join(os.tmpdir(), 'module-creation-test-'));
      service = new ModuleCreationService(projectRoot);
    });

    afterEach(async () => {
      jest.restoreAllMocks();
      await rm(projectRoot, { recursive: true, force: true });
    });

    it('persists a queued job for the module generation worker', async () => {
      const result = await service.createModule('User Management', [
        { name: 'name', type: 'string' },
        { name: 'email', type: 'string' },
        { name: 'age', type: 'number' },
        { name: 'isActive', type: 'boolean' },
        { name: 'joiningDate', type: 'date' },
      ]);

      expect(result.module_name).toBe('userManagement');
      expect(result.status).toBe('queued');
      expect(result.status_url).toBe(`/api/v1/forms/module_creation/${result.job_id}`);
      expect(result.fields_list).toHaveLength(5);

      const savedJob = JSON.parse(
        await readFile(
          path.join(projectRoot, 'logs', 'module-creation-jobs', `${result.job_id}.json`),
          'utf8'
        )
      );
      expect(savedJob.status).toBe('queued');
    });

    it('finds the latest persisted job by form ID after a refresh', async () => {
      const latest = await service.createModule('Employee Management', [
        { name: 'name', type: 'string' },
      ], 'form-1');
      await writeFile(
        path.join(projectRoot, 'logs', 'module-creation-jobs', `${latest.job_id}.json`),
        JSON.stringify({ ...latest, status: 'completed' })
      );
      const legacyJob = await service.createModule('Legacy Module', [
        { name: 'name', type: 'string' },
      ]);
      await writeFile(
        path.join(projectRoot, 'logs', 'module-creation-jobs', `${legacyJob.job_id}.json`),
        JSON.stringify({ ...legacyJob, form_id: undefined })
      );

      await expect(service.getLatestModuleCreationJob('', 'form-1')).resolves.toMatchObject({
        job_id: latest.job_id,
        form_id: 'form-1',
      });
      await expect(service.getLatestModuleCreationJob('', 'unknown-form')).resolves.toBeNull();
      await expect(service.getLatestModuleCreationJob('employeeManagement', 'other-form')).resolves.toBeNull();
      await expect(service.getLatestModuleCreationJob('legacyModule', 'form-1')).resolves.toMatchObject({
        job_id: latest.job_id,
      });
    });

    it('returns the existing queued job for duplicate requests from the same form', async () => {
      const fields = [{ name: 'name', type: 'string' }];
      const firstJob = await service.createModule('Employee Management', fields, 'form-1');

      await expect(service.moduleExists('employeeManagement')).resolves.toBe(false);
      await expect(service.createModule('Employee Management', fields, 'form-1')).rejects.toThrow(
        "already queued for 'employeeManagement'"
      );
      await expect(
        service.createModule('Employee Management', fields, 'form-2')
      ).rejects.toThrow("already queued for 'employeeManagement'");
      expect(firstJob.status).toBe('queued');
    });

    it('stops a queued job and starts the latest module when replace is requested', async () => {
      const fields = [{ name: 'name', type: 'string' }];
      const firstJob = await service.createModule('Employee Management', fields, 'form-1');
      const replacement = await service.createModule(
        'Vendor Management',
        fields,
        'form-2',
        { replaceActiveJob: true }
      );

      expect(replacement.job_id).not.toBe(firstJob.job_id);
      expect(replacement.status).toBe('queued');
      expect(replacement.module_name).toBe('vendorManagement');
      const stopped = JSON.parse(
        await readFile(
          path.join(projectRoot, 'logs', 'module-creation-jobs', `${firstJob.job_id}.json`),
          'utf8'
        )
      );
      expect(stopped.status).toBe('failed');
      expect(stopped.error).toContain('stopped so a newer module could start');
    });

    // ***** Start Form Builder Testing *****
    it('keeps a failed job retryable when generated backend files exist', async () => {
      const job = await service.createModule('Payroll Managment', [
        { name: 'name', type: 'string' },
      ], 'form-payroll');
      const jobPath = path.join(projectRoot, 'logs', 'module-creation-jobs', `${job.job_id}.json`);
      await writeFile(jobPath, JSON.stringify({
        ...job,
        status: 'failed',
        error: 'Compose refresh timed out',
      }));

      for (const artifact of [
        'controllers/payroll-managment.controller.ts',
        'services/payroll-managment.service.ts',
        'repositories/payroll-managment.repository.ts',
        'routes/payroll-managment.routes.ts',
      ]) {
        const artifactPath = path.join(projectRoot, 'src', 'application', artifact);
        await mkdir(path.dirname(artifactPath), { recursive: true });
        await writeFile(artifactPath, 'export {};');
      }

      await expect(service.getLatestModuleCreationJob('payrollManagment', 'form-payroll')).resolves.toMatchObject({
        status: 'failed',
        error: 'Compose refresh timed out',
      });
      await expect(
        service.createModule('Payroll Managment', [{ name: 'name', type: 'string' }], 'form-payroll')
      ).resolves.toMatchObject({ status: 'queued', form_id: 'form-payroll' });
    });
    // **** End Form Builder Testing ****

    it('treats a queued job with no progress as stale so a unique form can retry', async () => {
      const job = await service.createModule('Payroll Managment', [
        { name: 'name', type: 'string' },
      ], 'form-payroll');
      const jobPath = path.join(projectRoot, 'logs', 'module-creation-jobs', `${job.job_id}.json`);
      await writeFile(jobPath, JSON.stringify({
        ...job,
        status: 'queued',
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
      }));

      await expect(service.getLatestModuleCreationJob('payrollManagment', 'form-payroll')).resolves.toMatchObject({
        status: 'failed',
        error: expect.stringContaining('stalled'),
      });
      await expect(
        service.createModule('Payroll Managment', [{ name: 'name', type: 'string' }], 'form-payroll')
      ).resolves.toMatchObject({ status: 'queued', form_id: 'form-payroll' });
    });

    it('detects modules from generated backend files, not stale job history', async () => {
      const job = await service.createModule('Employee Information', [
        { name: 'name', type: 'string' },
      ]);
      const jobPath = path.join(projectRoot, 'logs', 'module-creation-jobs', `${job.job_id}.json`);
      await writeFile(jobPath, JSON.stringify({
        ...job,
        status: 'completed',
        result: {
          command: 'hygen',
          fields: 'name:string',
          added_files: ['src/application/controllers/employee-information.controller.ts'],
          injected_files: [],
          output: '',
          prisma_regenerated: true,
        },
      }));

      await expect(service.moduleExists('employeeInformation')).resolves.toBe(false);
      await expect(service.getModuleCreationJob(job.job_id)).resolves.toMatchObject({
        status: 'failed',
        error: expect.stringContaining('generated backend files are incomplete'),
      });

      for (const artifact of [
        'controllers/employee-information.controller.ts',
        'services/employee-information.service.ts',
        'repositories/employee-information.repository.ts',
        'routes/employee-information.routes.ts',
      ]) {
        const artifactPath = path.join(projectRoot, 'src', 'application', artifact);
        await mkdir(path.dirname(artifactPath), { recursive: true });
        await writeFile(artifactPath, 'export {};');
      }

      await expect(service.moduleExists('employeeInformation')).resolves.toBe(true);
      await expect(service.getModuleCreationJob(job.job_id)).resolves.toMatchObject({ status: 'completed' });
      await expect(service.createModule('Employee Information', [
        { name: 'name', type: 'string' },
      ])).rejects.toThrow("already exists in the backend source tree");
    });

    it('allows retry when only part of a failed module exists', async () => {
      const original = await service.createModule(
        'Partial Module',
        [{ name: 'name', type: 'string' }],
        'form-partial'
      );
      const originalPath = path.join(
        projectRoot,
        'logs',
        'module-creation-jobs',
        `${original.job_id}.json`
      );
      await writeFile(originalPath, JSON.stringify({ ...original, status: 'failed' }));
      const partialPath = path.join(
        projectRoot,
        'src',
        'application',
        'controllers',
        'partial-module.controller.ts'
      );
      await mkdir(path.dirname(partialPath), { recursive: true });
      await writeFile(partialPath, 'export {};');

      await expect(service.moduleExists('partialModule')).resolves.toBe(false);
      await expect(
        service.createModule('Partial Module', [{ name: 'name', type: 'string' }], 'form-partial')
      ).resolves.toMatchObject({ status: 'queued', form_id: 'form-partial' });
    });

    it('reads persisted job state and returns null for unknown jobs', async () => {
      const result = await service.createModule('Employee Management', [
        { name: 'name', type: 'string' },
      ]);

      await expect(service.getModuleCreationJob(result.job_id)).resolves.toMatchObject({
        job_id: result.job_id,
        status: 'queued',
      });
      await expect(service.getModuleCreationJob('missing-job-id')).resolves.toBeNull();
    });
  });
});
