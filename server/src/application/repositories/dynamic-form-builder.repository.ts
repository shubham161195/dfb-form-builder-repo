import { randomUUID } from 'node:crypto';

import {
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
  ValidationException,
} from '@application/errors';
import { CassandraTables } from '@config/cassandra';
import { getStorageProvider } from '@config/storage';
import cassandraService from '@helpers/cassandra.helper';
import { createTimeUuid } from '@helpers/time-uuid.helper';
import type {
  AuditRecord,
  CatalogKind,
  CatalogRecord,
  FormRecord,
  SubmissionRecord,
} from '@application/dynamic-form-builder/dynamic-form-builder.types';

const MASTER_TABLES = {
  'input-type': {
    byId: CassandraTables.inputTypeById,
    byCode: CassandraTables.inputTypeByCode,
    byActive: CassandraTables.inputTypeByActive,
  },
  validation: {
    byId: CassandraTables.validationById,
    byCode: CassandraTables.validationByCode,
    byActive: CassandraTables.validationByActive,
  },
  'js-event': {
    byId: CassandraTables.jsEventById,
    byCode: CassandraTables.jsEventByCode,
    byActive: CassandraTables.jsEventByActive,
  },
} as const;

function catalogKindOf(record: CatalogRecord): CatalogKind {
  if ('supportedAttributes' in record) return 'input-type';
  if ('eventName' in record) return 'js-event';
  return 'validation';
}

const parseDocument = <T>(value: unknown): T => JSON.parse(String(value)) as T;

const recordFromRow = <T>(row: unknown): T =>
  parseDocument<T>((row as { document: unknown }).document);

export class DynamicFormBuilderRepository {
  private getFormStorageKey(form: FormRecord): string {
    const formName = form.formId || form.id;
    const normalizedName = formName.replace(/\.json$/i, '');
    if (!/^[a-zA-Z0-9_-]+$/.test(normalizedName)) {
      throw new ValidationException(
        'Form ID must contain only letters, numbers, underscores, or hyphens.'
      );
    }
    return `forms/${normalizedName}.json`;
  }

  private async persistFormJson(form: FormRecord, key: string): Promise<void> {
    const storage = getStorageProvider();

    if (form.status === 'inactive') {
      await storage.delete(key);
      return;
    }

    await storage.upload(key, JSON.stringify(form, null, 2), {
      contentType: 'application/json',
    });
  }

  private assertReady(): void {
    if (!cassandraService.isCassandraEnabled() || !cassandraService.isReady()) {
      throw new ServiceUnavailableException(
        'Dynamic form storage requires a connected Cassandra service.'
      );
    }
  }

  async createCatalog(kind: CatalogKind, record: CatalogRecord): Promise<CatalogRecord> {
    this.assertReady();
    const tables = MASTER_TABLES[kind];
    const reserved = await cassandraService.execute(
      `INSERT INTO ${tables.byCode} (code, id) VALUES (?, ?) IF NOT EXISTS`,
      [record.code, record.id]
    );
    if (!reserved.first()?.['[applied]']) {
      throw new ConflictException(`The ${kind} code '${record.code}' already exists.`);
    }

    await cassandraService.batch([
      {
        query: `INSERT INTO ${tables.byId} (id, code, active, created_at, updated_at, document) VALUES (?, ?, ?, ?, ?, ?)`,
        params: [
          record.id,
          record.code,
          record.active,
          new Date(record.createdAt),
          new Date(record.updatedAt),
          JSON.stringify(record),
        ],
      },
      {
        query: `INSERT INTO ${tables.byActive} (active, id, updated_at, document) VALUES (?, ?, ?, ?)`,
        params: [record.active, record.id, new Date(record.updatedAt), JSON.stringify(record)],
      },
    ]);
    return record;
  }

  async getCatalog(kind: CatalogKind, id: string): Promise<CatalogRecord> {
    this.assertReady();
    const row = (
      await cassandraService.execute(
        `SELECT document FROM ${MASTER_TABLES[kind].byId} WHERE id = ?`,
        [id]
      )
    ).first();
    if (!row) {
      throw new NotFoundException(`${kind} '${id}' was not found.`);
    }
    return recordFromRow<CatalogRecord>(row);
  }

  async getCatalogByCode(kind: CatalogKind, code: string): Promise<CatalogRecord | null> {
    this.assertReady();
    const ref = (
      await cassandraService.execute(
        `SELECT id FROM ${MASTER_TABLES[kind].byCode} WHERE code = ?`,
        [code]
      )
    ).first();
    if (!ref) {
      return null;
    }
    const row = (
      await cassandraService.execute(
        `SELECT document FROM ${MASTER_TABLES[kind].byId} WHERE id = ?`,
        [ref.id]
      )
    ).first();
    return row ? recordFromRow<CatalogRecord>(row) : null;
  }

  async listCatalog(kind: CatalogKind, active?: boolean): Promise<CatalogRecord[]> {
    this.assertReady();
    const statuses = active === undefined ? [true, false] : [active];
    const rows: unknown[] = [];
    for (const status of statuses) {
      const result = await cassandraService.execute(
        `SELECT document FROM ${MASTER_TABLES[kind].byActive} WHERE active = ? LIMIT 10000`,
        [status]
      );
      rows.push(...result.rows);
    }
    return rows.map((row) => recordFromRow<CatalogRecord>(row));
  }

  async saveCatalog(record: CatalogRecord): Promise<CatalogRecord> {
    this.assertReady();
    const kind = catalogKindOf(record);
    const previous = await this.getCatalog(kind, record.id);
    if (previous.code !== record.code) {
      throw new ConflictException('Catalog codes are immutable after creation.');
    }
    const tables = MASTER_TABLES[kind];
    // Avoid DELETE+INSERT on the same byActive primary key in one batch: Cassandra assigns
    // one timestamp to the batch, and the DELETE wins — which drops the row from list indexes.
    const statements: Array<{ query: string; params: unknown[] }> = [
      {
        query: `INSERT INTO ${tables.byId} (id, code, active, created_at, updated_at, document) VALUES (?, ?, ?, ?, ?, ?)`,
        params: [
          record.id,
          record.code,
          record.active,
          new Date(record.createdAt),
          new Date(record.updatedAt),
          JSON.stringify(record),
        ],
      },
      {
        query: `INSERT INTO ${tables.byCode} (code, id) VALUES (?, ?)`,
        params: [record.code, record.id],
      },
    ];
    if (previous.active !== record.active) {
      statements.push({
        query: `DELETE FROM ${tables.byActive} WHERE active = ? AND id = ?`,
        params: [previous.active, record.id],
      });
    }
    statements.push({
      query: `INSERT INTO ${tables.byActive} (active, id, updated_at, document) VALUES (?, ?, ?, ?)`,
      params: [record.active, record.id, new Date(record.updatedAt), JSON.stringify(record)],
    });
    await cassandraService.batch(statements);
    return record;
  }

  async deleteCatalog(kind: CatalogKind, id: string): Promise<CatalogRecord> {
    this.assertReady();
    const record = await this.getCatalog(kind, id);
    const tables = MASTER_TABLES[kind];
    await cassandraService.batch([
      {
        query: `DELETE FROM ${tables.byId} WHERE id = ?`,
        params: [id],
      },
      {
        query: `DELETE FROM ${tables.byCode} WHERE code = ?`,
        params: [record.code],
      },
      {
        query: `DELETE FROM ${tables.byActive} WHERE active = ? AND id = ?`,
        params: [record.active, id],
      },
    ]);
    return record;
  }

  async createForm(form: FormRecord): Promise<FormRecord> {
    this.assertReady();
    const storageKey = this.getFormStorageKey(form);
    await cassandraService.batch([
      {
        query: `INSERT INTO ${CassandraTables.formById} (id, status, updated_at, document) VALUES (?, ?, ?, ?)`,
        params: [form.id, form.status, new Date(form.updatedAt), JSON.stringify(form)],
      },
      {
        query: `INSERT INTO ${CassandraTables.formByStatus} (status, id, updated_at, document) VALUES (?, ?, ?, ?)`,
        params: [form.status, form.id, new Date(form.updatedAt), JSON.stringify(form)],
      },
    ]);
    await this.persistFormJson(form, storageKey);
    return form;
  }

  async getForm(id: string): Promise<FormRecord> {
    this.assertReady();
    const row = (
      await cassandraService.execute(
        `SELECT document FROM ${CassandraTables.formById} WHERE id = ?`,
        [id]
      )
    ).first();
    if (!row) {
      throw new NotFoundException(`Form '${id}' was not found.`);
    }
    return recordFromRow<FormRecord>(row);
  }

  async listForms(status?: FormRecord['status']): Promise<FormRecord[]> {
    this.assertReady();
    const statuses: FormRecord['status'][] = status ? [status] : ['draft', 'published', 'inactive'];
    const rows: unknown[] = [];
    for (const currentStatus of statuses) {
      const result = await cassandraService.execute(
        `SELECT document FROM ${CassandraTables.formByStatus} WHERE status = ? LIMIT 10000`,
        [currentStatus]
      );
      rows.push(...result.rows);
    }
    return rows.map((row) => recordFromRow<FormRecord>(row));
  }

  async saveForm(form: FormRecord, previousStatus: FormRecord['status']): Promise<FormRecord> {
    this.assertReady();
    const storageKey = this.getFormStorageKey(form);
    // Same Cassandra batch timestamp rule as saveCatalog: do not DELETE+INSERT the same
    // formByStatus primary key in one batch when status is unchanged.
    const statements: Array<{ query: string; params: unknown[] }> = [
      {
        query: `INSERT INTO ${CassandraTables.formById} (id, status, updated_at, document) VALUES (?, ?, ?, ?)`,
        params: [form.id, form.status, new Date(form.updatedAt), JSON.stringify(form)],
      },
    ];
    if (previousStatus !== form.status) {
      statements.push({
        query: `DELETE FROM ${CassandraTables.formByStatus} WHERE status = ? AND id = ?`,
        params: [previousStatus, form.id],
      });
    }
    statements.push({
      query: `INSERT INTO ${CassandraTables.formByStatus} (status, id, updated_at, document) VALUES (?, ?, ?, ?)`,
      params: [form.status, form.id, new Date(form.updatedAt), JSON.stringify(form)],
    });
    await cassandraService.batch(statements);
    await this.persistFormJson(form, storageKey);
    return form;
  }

  async listFormVersions(formId: string): Promise<number[]> {
    this.assertReady();
    const result = await cassandraService.execute(
      `SELECT version FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? LIMIT 10000`,
      [formId]
    );
    return result.rows.map((row) => Number(row.version));
  }

  async deleteForm(formId: string): Promise<FormRecord> {
    this.assertReady();
    const form = await this.getForm(formId);
    const versions = await this.listFormVersions(formId);
    const submissions = await this.listSubmissions(formId);
    const storageKey = this.getFormStorageKey(form);
    const statements: Array<{ query: string; params: unknown[] }> = [
      {
        query: `DELETE FROM ${CassandraTables.formById} WHERE id = ?`,
        params: [formId],
      },
      {
        query: `DELETE FROM ${CassandraTables.formByStatus} WHERE status = ? AND id = ?`,
        params: [form.status, formId],
      },
    ];
    for (const version of versions) {
      statements.push({
        query: `DELETE FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? AND version = ?`,
        params: [formId, version],
      });
    }
    for (const submission of submissions) {
      statements.push(
        {
          query: `DELETE FROM ${CassandraTables.submissionById} WHERE id = ?`,
          params: [submission.id],
        },
        {
          query: `DELETE FROM ${CassandraTables.submissionByForm} WHERE form_id = ? AND submitted_at = ? AND id = ?`,
          params: [formId, new Date(submission.submittedAt), submission.id],
        }
      );
    }
    // Cassandra batches are capped; chunk to stay well under the limit.
    const chunkSize = 40;
    for (let index = 0; index < statements.length; index += chunkSize) {
      await cassandraService.batch(statements.slice(index, index + chunkSize));
    }
    const storage = getStorageProvider();
    await storage.delete(storageKey);
    return form;
  }

  async savePublishedVersion(form: FormRecord): Promise<FormRecord> {
    this.assertReady();
    const versionResult = await cassandraService.execute(
      `SELECT document FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? AND version = ?`,
      [form.id, form.version]
    );
    let published = form;
    const existing = versionResult.first();
    if (existing) {
      published = recordFromRow<FormRecord>(existing);
    } else {
      const inserted = await cassandraService.execute(
        `INSERT INTO ${CassandraTables.formVersionByForm} (form_id, version, published_at, document) VALUES (?, ?, ?, ?) IF NOT EXISTS`,
        [form.id, form.version, new Date(form.publishedAt!), JSON.stringify(form)]
      );
      if (!inserted.first()?.['[applied]']) {
        const winner = (
          await cassandraService.execute(
            `SELECT document FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? AND version = ?`,
            [form.id, form.version]
          )
        ).first();
        if (!winner) {
          throw new ConflictException('Form version could not be published.');
        }
        published = recordFromRow<FormRecord>(winner);
      }
    }
    const previous = await this.getForm(form.id);
    await this.saveForm(published, previous.status);
    return published;
  }

  async getPublishedForm(id: string, version?: number): Promise<FormRecord> {
    this.assertReady();
    const form = await this.getForm(id);
    if (version === undefined && (form.status === 'inactive' || form.version < 1)) {
      throw new NotFoundException(`Published form '${id}' was not found.`);
    }
    const result =
      version === undefined
        ? await cassandraService.execute(
            `SELECT document FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? LIMIT 1`,
            [id]
          )
        : await cassandraService.execute(
            `SELECT document FROM ${CassandraTables.formVersionByForm} WHERE form_id = ? AND version = ?`,
            [id, version]
          );
    const row = result.first();
    if (!row) {
      throw new NotFoundException('No published version exists for this form.');
    }
    const published = recordFromRow<FormRecord>(row);
    return published;
  }

  async createSubmission(submission: SubmissionRecord): Promise<SubmissionRecord> {
    this.assertReady();
    await cassandraService.batch([
      {
        query: `INSERT INTO ${CassandraTables.submissionById} (id, form_id, form_version, data, submitted_by, submitted_at) VALUES (?, ?, ?, ?, ?, ?)`,
        params: [
          submission.id,
          submission.formId,
          submission.formVersion,
          JSON.stringify(submission.data),
          submission.submittedBy,
          new Date(submission.submittedAt),
        ],
      },
      {
        query: `INSERT INTO ${CassandraTables.submissionByForm} (form_id, submitted_at, id, form_version, data, submitted_by) VALUES (?, ?, ?, ?, ?, ?)`,
        params: [
          submission.formId,
          new Date(submission.submittedAt),
          submission.id,
          submission.formVersion,
          JSON.stringify(submission.data),
          submission.submittedBy,
        ],
      },
    ]);
    return submission;
  }

  async getSubmission(formId: string, id: string): Promise<SubmissionRecord> {
    this.assertReady();
    const row = (
      await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.submissionById} WHERE id = ?`,
        [id]
      )
    ).first();
    if (!row || row.form_id !== formId) {
      throw new NotFoundException(`Submission '${id}' was not found.`);
    }
    return this.submissionFromRow(row);
  }

  async listSubmissions(formId: string): Promise<SubmissionRecord[]> {
    this.assertReady();
    const result = await cassandraService.execute(
      `SELECT * FROM ${CassandraTables.submissionByForm} WHERE form_id = ? LIMIT 10000`,
      [formId]
    );
    return result.rows.map((row) => this.submissionFromRow(row));
  }

  async createAudit(record: AuditRecord): Promise<void> {
    this.assertReady();
    await cassandraService.execute(
      `INSERT INTO ${CassandraTables.auditLogByEntity} (entity_type, entity_id, event_id, action, old_value, new_value, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.entityType,
        record.entityId,
        createTimeUuid(),
        record.action,
        JSON.stringify(record.oldValue),
        JSON.stringify(record.newValue),
        record.userId,
        new Date(record.createdAt),
      ]
    );
  }

  async listAudits(entityType: string, entityId: string): Promise<AuditRecord[]> {
    this.assertReady();
    const result = await cassandraService.execute(
      `SELECT * FROM ${CassandraTables.auditLogByEntity} WHERE entity_type = ? AND entity_id = ? LIMIT 1000`,
      [entityType, entityId]
    );
    return result.rows.map((row) => this.auditFromRow(row));
  }

  private auditFromRow(row: Record<string, unknown>): AuditRecord {
    const createdAt =
      row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at ?? Date.now()));
    return {
      id: String(row.event_id),
      entityType: String(row.entity_type),
      entityId: String(row.entity_id),
      action: String(row.action),
      oldValue: row.old_value ? parseDocument<unknown>(row.old_value) : null,
      newValue: row.new_value ? parseDocument<unknown>(row.new_value) : null,
      userId:
        row.user_id === null || row.user_id === undefined ? null : String(row.user_id),
      createdAt: createdAt.toISOString(),
    };
  }

  private submissionFromRow(row: Record<string, unknown>): SubmissionRecord {
    const submittedAt =
      row.submitted_at instanceof Date ? row.submitted_at : new Date(String(row.submitted_at));
    return {
      id: String(row.id),
      formId: String(row.form_id),
      formVersion: Number(row.form_version),
      data: parseDocument<Record<string, unknown>>(row.data),
      submittedBy:
        row.submitted_by === null || row.submitted_by === undefined
          ? null
          : String(row.submitted_by),
      submittedAt: submittedAt.toISOString(),
    };
  }

  newId(prefix: 'input_type' | 'validation' | 'js_event' | 'form' | 'submission'): string {
    return `${prefix}_${randomUUID()}`;
  }
}

export default new DynamicFormBuilderRepository();
