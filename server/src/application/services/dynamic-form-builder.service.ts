import { ConflictException, NotFoundException, ValidationException } from '@application/errors';
import type {
  DynamicFormField,
  FormDefinitionInput,
  PaginationInput,
} from '@application/validations/dynamic-form-builder.schema';
import dynamicFormBuilderRepository from '@repositories/dynamic-form-builder.repository';
import { domEventName, eventScriptRejection, formCssRejection } from '@application/dynamic-form-builder/form-behavior';
import type {
  AuditRecord,
  CatalogKind,
  CatalogRecord,
  FormRecord,
  InputTypeRecord,
  JsEventRecord,
  SubmissionRecord,
  ValidationRecord,
} from '@application/dynamic-form-builder/dynamic-form-builder.types';

type PageResult<T> = {
  items: T[];
  pagination: { total_records: number; page: number; per_page: number; total_pages: number };
};

const now = (): string => new Date().toISOString();

function catalogAuditEntity(kind: CatalogKind): string {
  if (kind === 'input-type') return 'input_type';
  if (kind === 'js-event') return 'js_event';
  return 'validation';
}

function assertSafeCustomCss(css: string | undefined): void {
  if (!css) return;
  const reason = formCssRejection(css);
  if (reason) throw new ValidationException(reason);
}

function paginate<T extends Record<string, unknown>>(
  values: T[],
  options: PaginationInput,
  sortValue: (record: T, key: string) => string | number
): PageResult<T> {
  const sorted = [...values].sort((left, right) => {
    const a = sortValue(left, options.sort);
    const b = sortValue(right, options.sort);
    const comparison = a < b ? -1 : a > b ? 1 : 0;
    return options.order === 'asc' ? comparison : -comparison;
  });
  const start = (options.page - 1) * options.per_page;
  return {
    items: sorted.slice(start, start + options.per_page),
    pagination: {
      total_records: sorted.length,
      page: options.page,
      per_page: options.per_page,
      total_pages: Math.ceil(sorted.length / options.per_page),
    },
  };
}

function valueMatchesType(value: unknown, type: string): boolean {
  switch (type.toLowerCase()) {
    case 'number':
    case 'range':
      return typeof value === 'number' && Number.isFinite(value);
    case 'checkbox':
    case 'switch':
      return typeof value === 'boolean';
    case 'multiselect':
    case 'multi-select':
    case 'checkbox-group':
      return Array.isArray(value);
    case 'multi-image':
    case 'multi-images':
    case 'multi-file':
    case 'multi-files':
    case 'table':
      return (
        Array.isArray(value) &&
        value.every((item) => typeof item === 'object' && item !== null && !Array.isArray(item))
      );
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    case 'date':
    case 'datetime':
      return typeof value === 'string' && !Number.isNaN(Date.parse(value));
    case 'text':
    case 'textarea':
    case 'email':
    case 'password':
    case 'url':
    case 'tel':
    case 'search':
    case 'select':
    case 'radio':
    case 'file':
      return typeof value === 'string';
    default:
      return value === null || ['string', 'number', 'boolean'].includes(typeof value);
  }
}

class DynamicFormBuilderService {
  private async audit(
    entityType: string,
    entityId: string,
    action: string,
    oldValue: unknown,
    newValue: unknown,
    userId: string | null
  ): Promise<void> {
    const record: AuditRecord = {
      entityType,
      entityId,
      action,
      oldValue,
      newValue,
      userId,
      createdAt: now(),
    };
    await dynamicFormBuilderRepository.createAudit(record);
  }

  private builtinInputTypesReady = false;
  private showInListAttributeReady = false;

  /** Ensures every catalogued input type allows the cross-cutting `showInList` form-field flag. */
  private async ensureShowInListOnAllInputTypes(): Promise<void> {
    if (this.showInListAttributeReady) return;
    const records = await dynamicFormBuilderRepository.listCatalog('input-type', undefined);
    for (const record of records) {
      if (!record || !('supportedAttributes' in record)) continue;
      const input = record as InputTypeRecord;
      if (input.supportedAttributes.includes('showInList')) continue;
      await dynamicFormBuilderRepository.saveCatalog({
        ...input,
        supportedAttributes: [...input.supportedAttributes, 'showInList'],
        updatedAt: now(),
      });
    }
    this.showInListAttributeReady = true;
  }

  private async ensureBuiltinInputTypes(): Promise<void> {
    if (this.builtinInputTypesReady) return;
    const builtin = [
      {
        code: 'multiselect',
        label: 'Multiselect',
        description: 'Choose more than one option',
        icon: '',
        supportedAttributes: ['placeholder', 'className', 'defaultValue', 'options', 'showInList'],
        active: true,
      },
      {
        code: 'multi-image',
        label: 'Multi image upload',
        description: 'Upload more than one image',
        icon: '',
        supportedAttributes: ['placeholder', 'className', 'showInList'],
        active: true,
      },
      {
        code: 'multi-file',
        label: 'Multi file upload',
        description: 'Upload more than one file',
        icon: '',
        supportedAttributes: ['placeholder', 'className', 'showInList'],
        active: true,
      },
      {
        code: 'table',
        label: 'Table',
        description: 'Repeatable rows with configurable columns stored as JSON',
        icon: '',
        supportedAttributes: ['tableColumns', 'className', 'placeholder', 'showInList'],
        active: true,
      },
    ];
    for (const input of builtin) {
      const existing = await dynamicFormBuilderRepository.getCatalogByCode('input-type', input.code);
      if (!existing) {
        await this.createInputType(input, null);
      }
    }
    const required = await dynamicFormBuilderRepository.getCatalogByCode('validation', 'required');
    const applicable = required && 'applicableInputTypes' in required && Array.isArray(required.applicableInputTypes)
      ? required.applicableInputTypes
      : null;
    if (required && applicable) {
      const missing = ['multiselect', 'multi-image', 'multi-file', 'table'].filter(
        (code) => !applicable.includes(code)
      );
      if (missing.length > 0) {
        await this.updateValidation(
          required.id,
          { applicableInputTypes: [...applicable, ...missing] },
          null
        );
      }
    }
    this.builtinInputTypesReady = true;
  }

  async listCatalog(
    kind: CatalogKind,
    query: PaginationInput & { active?: string }
  ): Promise<PageResult<CatalogRecord>> {
    if (kind === 'input-type') {
      await this.ensureBuiltinInputTypes();
    }
    // Admin lists omit `active` to show both; filter only when explicitly provided.
    const active = query.active === undefined ? undefined : query.active === 'true';
    const records = await dynamicFormBuilderRepository.listCatalog(kind, active);
    return paginate(records as unknown as Array<Record<string, unknown>>, query, (record, key) => {
      const value = record[key];
      return typeof value === 'number' ? value : String(value ?? '');
    }) as unknown as PageResult<CatalogRecord>;
  }

  async createInputType(
    input: Omit<InputTypeRecord, 'id' | 'createdAt' | 'updatedAt'>,
    userId: string | null
  ): Promise<InputTypeRecord> {
    const timestamp = now();
    const record: InputTypeRecord = {
      ...input,
      id: dynamicFormBuilderRepository.newId('input_type'),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const created = (await dynamicFormBuilderRepository.createCatalog(
      'input-type',
      record
    )) as InputTypeRecord;
    await this.audit('input_type', created.id, 'CREATE', null, created, userId);
    return created;
  }

  async updateInputType(
    id: string,
    patch: Partial<InputTypeRecord>,
    userId: string | null
  ): Promise<InputTypeRecord> {
    const oldValue = (await dynamicFormBuilderRepository.getCatalog(
      'input-type',
      id
    )) as InputTypeRecord;
    if (patch.code !== undefined && patch.code !== oldValue.code) {
      throw new ConflictException('Catalog codes are immutable after creation.');
    }
    const updated = (await dynamicFormBuilderRepository.saveCatalog({
      ...oldValue,
      ...patch,
      id,
      code: oldValue.code,
      createdAt: oldValue.createdAt,
      updatedAt: now(),
    })) as InputTypeRecord;
    await this.audit('input_type', id, 'UPDATE', oldValue, updated, userId);
    return updated;
  }

  async deactivateCatalog(
    kind: CatalogKind,
    id: string,
    userId: string | null
  ): Promise<CatalogRecord> {
    return this.setCatalogStatus(kind, id, 'inactive', userId);
  }

  async setCatalogStatus(
    kind: CatalogKind,
    id: string,
    status: 'active' | 'inactive',
    userId: string | null
  ): Promise<CatalogRecord> {
    const oldValue = await dynamicFormBuilderRepository.getCatalog(kind, id);
    const active = status === 'active';
    if (oldValue.active === active) {
      return oldValue;
    }
    const updated = await dynamicFormBuilderRepository.saveCatalog({
      ...oldValue,
      active,
      updatedAt: now(),
    });
    await this.audit(
      catalogAuditEntity(kind),
      id,
      active ? 'ACTIVATE' : 'DEACTIVATE',
      oldValue,
      updated,
      userId
    );
    return updated;
  }

  async hardDeleteCatalog(
    kind: CatalogKind,
    id: string,
    userId: string | null
  ): Promise<CatalogRecord> {
    const deleted = await dynamicFormBuilderRepository.deleteCatalog(kind, id);
    await this.audit(
      catalogAuditEntity(kind),
      id,
      'DELETE',
      deleted,
      null,
      userId
    );
    return deleted;
  }

  async createValidation(
    input: Omit<ValidationRecord, 'id' | 'createdAt' | 'updatedAt'>,
    userId: string | null
  ): Promise<ValidationRecord> {
    const timestamp = now();
    const record: ValidationRecord = {
      ...input,
      id: dynamicFormBuilderRepository.newId('validation'),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const created = (await dynamicFormBuilderRepository.createCatalog(
      'validation',
      record
    )) as ValidationRecord;
    await this.audit('validation', created.id, 'CREATE', null, created, userId);
    return created;
  }

  async updateValidation(
    id: string,
    patch: Partial<ValidationRecord>,
    userId: string | null
  ): Promise<ValidationRecord> {
    const oldValue = (await dynamicFormBuilderRepository.getCatalog(
      'validation',
      id
    )) as ValidationRecord;
    if (patch.code !== undefined && patch.code !== oldValue.code) {
      throw new ConflictException('Catalog codes are immutable after creation.');
    }
    const updated = (await dynamicFormBuilderRepository.saveCatalog({
      ...oldValue,
      ...patch,
      id,
      code: oldValue.code,
      createdAt: oldValue.createdAt,
      updatedAt: now(),
    })) as ValidationRecord;
    await this.audit('validation', id, 'UPDATE', oldValue, updated, userId);
    return updated;
  }

  async createJsEvent(
    input: Omit<JsEventRecord, 'id' | 'createdAt' | 'updatedAt' | 'eventName'> & { eventName?: string },
    userId: string | null
  ): Promise<JsEventRecord> {
    const timestamp = now();
    const record: JsEventRecord = {
      ...input,
      description: input.description ?? '',
      applicableInputTypes: input.applicableInputTypes ?? [],
      eventName: domEventName(input.code),
      id: dynamicFormBuilderRepository.newId('js_event'),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const created = (await dynamicFormBuilderRepository.createCatalog(
      'js-event',
      record
    )) as JsEventRecord;
    await this.audit('js_event', created.id, 'CREATE', null, created, userId);
    return created;
  }

  async updateJsEvent(
    id: string,
    patch: Partial<JsEventRecord>,
    userId: string | null
  ): Promise<JsEventRecord> {
    const oldValue = (await dynamicFormBuilderRepository.getCatalog(
      'js-event',
      id
    )) as JsEventRecord;
    if (patch.code !== undefined && patch.code !== oldValue.code) {
      throw new ConflictException('Catalog codes are immutable after creation.');
    }
    const updated = (await dynamicFormBuilderRepository.saveCatalog({
      ...oldValue,
      ...patch,
      id,
      code: oldValue.code,
      eventName: domEventName(oldValue.code),
      createdAt: oldValue.createdAt,
      updatedAt: now(),
    })) as JsEventRecord;
    await this.audit('js_event', id, 'UPDATE', oldValue, updated, userId);
    return updated;
  }

  private async catalogSnapshots(fields: DynamicFormField[]): Promise<
    Pick<FormRecord, 'inputTypesSnapshot' | 'validationRulesSnapshot' | 'jsEventsSnapshot'>
  > {
    const inputTypesSnapshot: FormRecord['inputTypesSnapshot'] = {};
    const validationRulesSnapshot: FormRecord['validationRulesSnapshot'] = {};
    const jsEventsSnapshot: NonNullable<FormRecord['jsEventsSnapshot']> = {};
    for (const field of fields) {
      const input = await dynamicFormBuilderRepository.getCatalogByCode('input-type', field.type);
      if (!input || !('supportedAttributes' in input)) {
        throw new ValidationException(`Input type '${field.type}' is unavailable.`);
      }
      inputTypesSnapshot[field.type] = input;
      for (const rule of field.validations) {
        const validation = await dynamicFormBuilderRepository.getCatalogByCode('validation', rule.type);
        if (!validation || !('configSchema' in validation)) {
          throw new ValidationException(`Validation '${rule.type}' is unavailable.`);
        }
        validationRulesSnapshot[rule.type] = validation;
      }
      for (const binding of field.events ?? []) {
        const eventRecord = await dynamicFormBuilderRepository.getCatalogByCode('js-event', binding.code);
        if (!eventRecord || !('eventName' in eventRecord)) {
          throw new ValidationException(`JavaScript event '${binding.code}' is unavailable.`);
        }
        jsEventsSnapshot[binding.code] = eventRecord;
      }
    }
    return {
      inputTypesSnapshot,
      validationRulesSnapshot,
      ...(Object.keys(jsEventsSnapshot).length > 0 ? { jsEventsSnapshot } : {}),
    };
  }

  private async validateFields(fields: DynamicFormField[]): Promise<void> {
    await this.ensureBuiltinInputTypes();
    await this.ensureShowInListOnAllInputTypes();
    const inputTypes = new Map<string, InputTypeRecord>();
    const validationTypes = new Map<string, ValidationRecord>();
    for (const field of fields) {
      let inputType = inputTypes.get(field.type);
      if (!inputType) {
        const found = await dynamicFormBuilderRepository.getCatalogByCode('input-type', field.type);
        if (!found || !found.active || !('supportedAttributes' in found)) {
          throw new ValidationException(`Input type '${field.type}' is not active.`);
        }
        inputType = found;
        inputTypes.set(field.type, inputType);
      }
      const reserved = new Set([
        'fieldId',
        'type',
        'label',
        'required',
        'validations',
        'showInList',
        'optionsSource',
        'optionsSearchable',
        'optionsMinSearchLength',
        'optionsApiExternal',
        'optionsApiCurl',
        'optionsAuth',
        'optionsLabelKey',
        'optionsValueKey',
        'events',
      ]);
      const dynamicSelectAttributes = field.type === 'cascading-select' || field.type === 'cascading_select'
        ? new Set(['parentFieldId', 'optionsApiUrl'])
        : field.type === 'select' || field.type === 'multiselect' || field.type === 'multi-select'
          ? new Set(['optionsApiUrl'])
          : new Set<string>();
      for (const attribute of Object.keys(field)) {
        if (
          !reserved.has(attribute)
          && !dynamicSelectAttributes.has(attribute)
          && !inputType.supportedAttributes.includes(attribute)
        ) {
          throw new ValidationException(
            `Attribute '${attribute}' is not supported by input type '${field.type}'.`
          );
        }
      }

      if (field.parentFieldId && field.type !== 'cascading-select' && field.type !== 'cascading_select') {
        throw new ValidationException(`Input type '${field.type}' cannot depend on a parent field.`);
      }
      if (field.type === 'cascading-select' || field.type === 'cascading_select') {
        if (!field.parentFieldId || !field.optionsApiUrl) {
          throw new ValidationException('Cascading selects require a parent field and an options API URL.');
        }
        const parentField = fields.find((candidate) => candidate.fieldId === field.parentFieldId);
        if (!parentField || (parentField.type !== 'select' && parentField.type !== 'cascading-select' && parentField.type !== 'cascading_select')) {
          throw new ValidationException(`Cascading select parent '${field.parentFieldId}' must be a select field in the same form.`);
        }
      }
      if (
        field.optionsApiUrl
        && field.type !== 'select'
        && field.type !== 'multiselect'
        && field.type !== 'multi-select'
        && field.type !== 'cascading-select'
        && field.type !== 'cascading_select'
      ) {
        throw new ValidationException(`Input type '${field.type}' cannot load options from an API.`);
      }
      if (field.type === 'table') {
        const tableColumns = (field as DynamicFormField & { tableColumns?: unknown }).tableColumns;
        const hasColumns = Array.isArray(tableColumns)
          && tableColumns.some((column) => typeof column === 'string' && column.trim().length > 0);
        if (!hasColumns) {
          throw new ValidationException('Table fields require at least one column in tableColumns.');
        }
      }

      for (const rule of field.validations) {
        let validation = validationTypes.get(rule.type);
        if (!validation) {
          const found = await dynamicFormBuilderRepository.getCatalogByCode(
            'validation',
            rule.type
          );
          if (!found || !found.active || !('configSchema' in found)) {
            throw new ValidationException(`Validation '${rule.type}' is not active.`);
          }
          validation = found;
          validationTypes.set(rule.type, validation);
        }
        const stringFieldTypes = new Set(['text', 'textarea', 'email', 'password', 'search', 'tel', 'url']);
        const numericFieldTypes = new Set(['number', 'range']);
        if (
          // ***** Start Form Builder Testing *****
          ['minlength', 'maxlength', 'email', 'url', 'pattern', 'phone', 'tel', 'mobile'].includes(rule.type) &&
          // **** End Form Builder Testing ****
          !stringFieldTypes.has(field.type)
        ) {
          throw new ValidationException(`Validation '${rule.type}' requires a string input type.`);
        }
        // ***** Start Form Builder Testing *****
        if (['min', 'max', 'integer'].includes(rule.type) && !numericFieldTypes.has(field.type)) {
          throw new ValidationException(`Validation '${rule.type}' requires a numeric input type.`);
        }
        // **** End Form Builder Testing ****
        const valueSchema = validation.configSchema.value as
          | { type?: string; required?: boolean }
          | undefined;
        const expectedParameterType = ['minlength', 'maxlength', 'min', 'max'].includes(rule.type)
          ? 'number'
          : rule.type === 'pattern'
            ? 'string'
            : undefined;
        if (expectedParameterType && valueSchema?.type !== expectedParameterType) {
          throw new ValidationException(
            `Validation '${rule.type}' must declare a '${expectedParameterType}' value in configSchema.`
          );
        }
        if (expectedParameterType && valueSchema?.required !== true) {
          throw new ValidationException(
            `Validation '${rule.type}' must require its value in configSchema.`
          );
        }
        if (valueSchema?.required && rule.value === undefined) {
          throw new ValidationException(`Validation '${rule.type}' requires a value.`);
        }
        if (rule.value !== undefined && valueSchema?.type) {
          const expectedType = valueSchema.type;
          const actualType = Array.isArray(rule.value) ? 'array' : typeof rule.value;
          if (actualType !== expectedType) {
            throw new ValidationException(
              `Validation '${rule.type}' value must be of type '${expectedType}'.`
            );
          }
        }
      }

      if (field.events !== undefined && !Array.isArray(field.events)) {
        throw new ValidationException(`Field '${field.fieldId}' events must be a list.`);
      }
      const seenEvents = new Set<string>();
      for (const binding of field.events ?? []) {
        const scriptError = eventScriptRejection(binding.script ?? '');
        if (scriptError) throw new ValidationException(scriptError);
        if (seenEvents.has(binding.code)) {
          throw new ValidationException(`Field '${field.fieldId}' repeats JavaScript event '${binding.code}'.`);
        }
        seenEvents.add(binding.code);
        const found = await dynamicFormBuilderRepository.getCatalogByCode('js-event', binding.code);
        if (!found || !found.active || !('eventName' in found)) {
          throw new ValidationException(`JavaScript event '${binding.code}' is not active.`);
        }
        const applicable = found.applicableInputTypes ?? [];
        if (
          applicable.length > 0
          && !applicable.some((item) => item.toLowerCase() === field.type.toLowerCase())
        ) {
          throw new ValidationException(
            `JavaScript event '${binding.code}' does not apply to input type '${field.type}'.`
          );
        }
      }
    }
  }

  async createForm(input: FormDefinitionInput, userId: string | null): Promise<FormRecord> {
    assertSafeCustomCss(input.customCss);
    await this.validateFields(input.fields);
    const timestamp = now();
    const form: FormRecord = {
      id: dynamicFormBuilderRepository.newId('form'),
      formId: input.formId,
      name: input.name,
      description: input.description ?? '',
      moduleUrl: input.moduleUrl,
      seo: input.seo ?? { enabled: false, title: '', description: '', keywords: '' },
      customCss: input.customCss ?? '',
      version: 0,
      status: 'draft',
      fields: input.fields,
      createdBy: userId ?? input.createdBy ?? null,
      updatedBy: userId,
      createdAt: timestamp,
      updatedAt: timestamp,
      publishedAt: null,
    };
    await dynamicFormBuilderRepository.createForm(form);
    await this.audit('form', form.id, 'CREATE', null, form, userId);
    return form;
  }

  async listForms(
    query: PaginationInput & { status?: FormRecord['status'] }
  ): Promise<PageResult<FormRecord>> {
    const forms = await dynamicFormBuilderRepository.listForms(query.status);
    return paginate(forms as unknown as Array<Record<string, unknown>>, query, (form, key) => {
      const value = form[key];
      return typeof value === 'number' ? value : String(value ?? '');
    }) as unknown as PageResult<FormRecord>;
  }

  async getForm(id: string, version?: number, allowDraft = false): Promise<FormRecord> {
    const form = await dynamicFormBuilderRepository.getForm(id);
    if (version !== undefined) {
      return dynamicFormBuilderRepository.getPublishedForm(id, version);
    }
    if (form.status === 'draft' && allowDraft) {
      return form;
    }
    if (form.version > 0 && form.status !== 'inactive') {
      return dynamicFormBuilderRepository.getPublishedForm(id);
    }
    throw new NotFoundException(`Published form '${id}' was not found.`);
  }

  async createNextDraft(id: string, userId: string | null): Promise<FormRecord> {
    const published = await dynamicFormBuilderRepository.getForm(id);
    if (published.status !== 'published' || published.version < 1) {
      throw new ConflictException('A new draft can only be started from a published form.');
    }
    const snapshot = await dynamicFormBuilderRepository.getPublishedForm(id, published.version);
    const draft: FormRecord = {
      ...snapshot,
      status: 'draft',
      updatedBy: userId,
      updatedAt: now(),
    };
    await dynamicFormBuilderRepository.saveForm(draft, published.status);
    await this.audit('form', id, 'START_DRAFT', published, draft, userId);
    return draft;
  }

  async updateForm(
    id: string,
    input: FormDefinitionInput,
    userId: string | null
  ): Promise<FormRecord> {
    const oldValue = await dynamicFormBuilderRepository.getForm(id);
    if (oldValue.status !== 'draft' && oldValue.status !== 'published' && oldValue.status !== 'inactive') {
      throw new ConflictException('Only draft forms can be edited.');
    }
    if (oldValue.status === 'inactive' && oldValue.version < 1) {
      throw new ConflictException('Activate the form before saving changes.');
    }
    assertSafeCustomCss(input.customCss);
    await this.validateFields(input.fields);
    const updated: FormRecord = {
      ...oldValue,
      formId: input.formId ?? oldValue.formId,
      name: input.name,
      description: input.description ?? oldValue.description ?? '',
      moduleUrl: input.moduleUrl ?? oldValue.moduleUrl,
      seo: input.seo ?? oldValue.seo ?? { enabled: false, title: '', description: '', keywords: '' },
      customCss: input.customCss !== undefined ? input.customCss : (oldValue.customCss ?? ''),
      fields: input.fields,
      updatedBy: userId,
      updatedAt: now(),
    };
    if (oldValue.status === 'draft') {
      await dynamicFormBuilderRepository.saveForm(updated, oldValue.status);
      await this.audit('form', id, 'UPDATE', oldValue, updated, userId);
      return updated;
    }

    // A published (or deactivated published) form cannot be overwritten in place.
    // Save changes publishes the next version so the previous submission schema stays intact.
    const snapshots = await this.catalogSnapshots(updated.fields);
    const published: FormRecord = {
      ...updated,
      ...snapshots,
      version: oldValue.version + 1,
      status: 'published',
      publishedAt: now(),
    };
    const result = await dynamicFormBuilderRepository.savePublishedVersion(published);
    await this.audit('form', id, 'UPDATE', oldValue, result, userId);
    if (oldValue.status !== 'inactive') {
      return result;
    }
    const inactive: FormRecord = {
      ...result,
      status: 'inactive',
      updatedBy: userId,
      updatedAt: now(),
    };
    await dynamicFormBuilderRepository.saveForm(inactive, result.status);
    return inactive;
  }

  async deactivateForm(id: string, userId: string | null): Promise<FormRecord> {
    return this.setFormStatus(id, 'inactive', userId);
  }

  async setFormStatus(
    id: string,
    status: 'active' | 'inactive',
    userId: string | null
  ): Promise<FormRecord> {
    const oldValue = await dynamicFormBuilderRepository.getForm(id);
    if (status === 'inactive') {
      if (oldValue.status === 'inactive') {
        return oldValue;
      }
      const updated: FormRecord = {
        ...oldValue,
        status: 'inactive',
        updatedBy: userId,
        updatedAt: now(),
      };
      await dynamicFormBuilderRepository.saveForm(updated, oldValue.status);
      await this.audit('form', id, 'DEACTIVATE', oldValue, updated, userId);
      return updated;
    }

    if (oldValue.status !== 'inactive') {
      return oldValue;
    }
    const restored: FormRecord = {
      ...oldValue,
      status: oldValue.version > 0 ? 'published' : 'draft',
      updatedBy: userId,
      updatedAt: now(),
    };
    await dynamicFormBuilderRepository.saveForm(restored, oldValue.status);
    await this.audit('form', id, 'ACTIVATE', oldValue, restored, userId);
    return restored;
  }

  async hardDeleteForm(id: string, userId: string | null): Promise<FormRecord> {
    const deleted = await dynamicFormBuilderRepository.deleteForm(id);
    await this.audit('form', id, 'DELETE', deleted, null, userId);
    return deleted;
  }

  async publishForm(id: string, userId: string | null): Promise<FormRecord> {
    const draft = await dynamicFormBuilderRepository.getForm(id);
    if (draft.status !== 'draft') {
      throw new ConflictException('Only draft forms can be published.');
    }
    await this.validateFields(draft.fields);

    const published: FormRecord = {
      ...draft,
      ...(await this.catalogSnapshots(draft.fields)),
      version: draft.version + 1,
      status: 'published',
      updatedBy: userId,
      updatedAt: now(),
      publishedAt: now(),
    };
    const result = await dynamicFormBuilderRepository.savePublishedVersion(published);
    await this.audit('form', id, 'PUBLISH', draft, result, userId);
    return result;
  }

  private validateRule(
    field: DynamicFormField,
    rule: DynamicFormField['validations'][number],
    value: unknown,
    validation: ValidationRecord
  ): string | null {
    const text = typeof value === 'string' ? value : '';
    const number = typeof value === 'number' ? value : Number.NaN;
    const ruleType = rule.type.toLowerCase();
    const ruleValue = rule.value;
    let invalid = false;
    switch (ruleType) {
      case 'required':
        invalid =
          value === null ||
          value === undefined ||
          value === '' ||
          (typeof value === 'string' && value.trim() === '') ||
          (Array.isArray(value) && value.length === 0) ||
          ((field.type === 'checkbox' || field.type === 'switch') && value === false);
        break;
      case 'minlength':
        invalid = text.length < Number(ruleValue);
        break;
      case 'maxlength':
        invalid = text.length > Number(ruleValue);
        break;
      case 'min':
        invalid = number < Number(ruleValue);
        break;
      case 'max':
        invalid = number > Number(ruleValue);
        break;
      case 'email':
        invalid = typeof value === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        break;
      case 'url':
        try {
          if (typeof value === 'string') {
            new URL(value);
          }
        } catch {
          invalid = true;
        }
        break;
      // ***** Start Form Builder Testing *****
      case 'integer':
        invalid = !Number.isInteger(number);
        break;
      case 'phone':
      case 'tel':
        invalid = typeof value !== 'string' || !/^[0-9]{10}$/.test(value);
        break;
      case 'mobile':
        invalid = typeof value !== 'string' || !/^[6-9][0-9]{9}$/.test(value);
        break;
      // **** End Form Builder Testing ****
      case 'pattern':
        if (
          typeof ruleValue !== 'string' ||
          ruleValue.length > 128 ||
          /\([^)]*[+*][^)]*\)[+*{]/.test(ruleValue)
        ) {
          return `${field.label} has an invalid pattern rule.`;
        }
        try {
          invalid = !new RegExp(ruleValue).test(text);
        } catch {
          return `${field.label} has an invalid pattern rule.`;
        }
        break;
      default:
        return null;
    }
    if (!invalid) {
      return null;
    }
    return validation.message
      .replace(/\{value\}/g, String(ruleValue ?? ''))
      .replace(/\{field\}/g, field.label);
  }

  async submitForm(
    formId: string,
    data: Record<string, unknown>,
    submittedBy: string | null
  ): Promise<SubmissionRecord> {
    const form = await dynamicFormBuilderRepository.getPublishedForm(formId);
    const errors: string[] = [];
    const fieldsById = new Map(form.fields.map((field) => [field.fieldId, field]));
    for (const key of Object.keys(data)) {
      if (!fieldsById.has(key)) {
        errors.push(`Unknown field '${key}'.`);
      }
    }
    for (const field of form.fields) {
      const value = data[field.fieldId];
      const present = Object.prototype.hasOwnProperty.call(data, field.fieldId);
      const uncheckedBoolean = (field.type === 'checkbox' || field.type === 'switch') && value === false;
      const emptySelection = Array.isArray(value) && value.length === 0 && (
        field.type === 'multiselect' ||
        field.type === 'multi-select' ||
        field.type === 'multi-image' ||
        field.type === 'multi-images' ||
        field.type === 'multi-file' ||
        field.type === 'multi-files' ||
        field.type === 'table'
      );
      if (
        field.required &&
        (!present ||
          value === null ||
          value === undefined ||
          value === '' ||
          (typeof value === 'string' && value.trim() === '') ||
          uncheckedBoolean ||
          emptySelection)
      ) {
        errors.push(`${field.label} is required.`);
        continue;
      }
      for (const rule of field.validations.filter(
        (item) => item.type.toLowerCase() === 'required'
      )) {
        if (field.required) {
          continue;
        }
        const definition = form.validationRulesSnapshot?.[rule.type];
        if (!definition) {
          throw new ValidationException(`Published validation '${rule.type}' is missing.`);
        }
        const message = this.validateRule(field, rule, value, definition);
        if (message) {
          errors.push(message);
        }
      }
      if (!present || value === null || value === undefined || value === '') {
        continue;
      }
      if (!valueMatchesType(value, field.type)) {
        errors.push(`${field.label} must have the expected '${field.type}' value type.`);
        continue;
      }
      if (field.type === 'select' || field.type === 'radio') {
        const options = field.options;
        if (
          Array.isArray(options) &&
          !options.some((option) =>
            typeof option === 'object' && option !== null
              ? (option as Record<string, unknown>).value === value
              : option === value
          )
        ) {
          errors.push(`${field.label} contains an unsupported option.`);
        }
      }
      if (
        (field.type === 'multiselect' || field.type === 'multi-select') &&
        Array.isArray(field.options) &&
        field.options.length > 0 &&
        Array.isArray(value)
      ) {
        const allowed = new Set(
          field.options.map((option) =>
            String(
              typeof option === 'object' && option !== null
                ? (option as Record<string, unknown>).value
                : option
            )
          )
        );
        if (value.some((item) => !allowed.has(String(item)))) {
          errors.push(`${field.label} contains an unsupported option.`);
        }
      }
      for (const rule of field.validations.filter(
        (item) => item.type.toLowerCase() !== 'required'
      )) {
        const definition = form.validationRulesSnapshot?.[rule.type];
        if (!definition) {
          throw new ValidationException(`Published validation '${rule.type}' is missing.`);
        }
        const message = this.validateRule(field, rule, value, definition);
        if (message) {
          errors.push(message);
        }
      }
    }
    if (errors.length) {
      throw new ValidationException(
        'Submission data failed form validation.',
        JSON.stringify(errors)
      );
    }

    const submission: SubmissionRecord = {
      id: dynamicFormBuilderRepository.newId('submission'),
      formId,
      formVersion: form.version,
      data,
      submittedBy,
      submittedAt: now(),
    };
    return dynamicFormBuilderRepository.createSubmission(submission);
  }

  async listSubmissions(
    formId: string,
    query: PaginationInput & { from?: string; to?: string; version?: number }
  ): Promise<PageResult<SubmissionRecord>> {
    await dynamicFormBuilderRepository.getForm(formId);
    let submissions = await dynamicFormBuilderRepository.listSubmissions(formId);
    if (query.version !== undefined) {
      submissions = submissions.filter((item) => item.formVersion === query.version);
    }
    if (query.from) {
      submissions = submissions.filter((item) => item.submittedAt >= query.from!);
    }
    if (query.to) {
      submissions = submissions.filter((item) => item.submittedAt <= query.to!);
    }
    return paginate(submissions as unknown as Array<Record<string, unknown>>, query, (item) =>
      String(item.submittedAt ?? '')
    ) as unknown as PageResult<SubmissionRecord>;
  }

  async listAllSubmissions(
    query: PaginationInput & { from?: string; to?: string; version?: number; formId?: string }
  ): Promise<PageResult<SubmissionRecord & { formName: string }>> {
    const forms = await dynamicFormBuilderRepository.listForms();
    const formNameById = new Map(forms.map((form) => [form.id, form.name]));
    const targetForms = query.formId ? forms.filter((form) => form.id === query.formId) : forms;
    const submissions: Array<SubmissionRecord & { formName: string }> = [];
    for (const form of targetForms) {
      const rows = await dynamicFormBuilderRepository.listSubmissions(form.id);
      for (const row of rows) {
        submissions.push({ ...row, formName: formNameById.get(row.formId) ?? row.formId });
      }
    }
    let filtered = submissions;
    if (query.version !== undefined) {
      filtered = filtered.filter((item) => item.formVersion === query.version);
    }
    if (query.from) {
      filtered = filtered.filter((item) => item.submittedAt >= query.from!);
    }
    if (query.to) {
      filtered = filtered.filter((item) => item.submittedAt <= query.to!);
    }
    return paginate(filtered as unknown as Array<Record<string, unknown>>, query, (item) =>
      String(item.submittedAt ?? '')
    ) as unknown as PageResult<SubmissionRecord & { formName: string }>;
  }

  async listAuditLogs(
    query: PaginationInput & { entityType?: string; entityId?: string }
  ): Promise<PageResult<AuditRecord>> {
    const logs: AuditRecord[] = [];
    if (query.entityType && query.entityId) {
      logs.push(
        ...(await dynamicFormBuilderRepository.listAudits(query.entityType, query.entityId))
      );
    } else {
      const [inputTypes, validations, forms] = await Promise.all([
        dynamicFormBuilderRepository.listCatalog('input-type'),
        dynamicFormBuilderRepository.listCatalog('validation'),
        dynamicFormBuilderRepository.listForms(),
      ]);
      const targets: Array<{ entityType: string; entityId: string }> = [
        ...inputTypes.map((item) => ({ entityType: 'input_type', entityId: item.id })),
        ...validations.map((item) => ({ entityType: 'validation', entityId: item.id })),
        ...forms.map((item) => ({ entityType: 'form', entityId: item.id })),
      ].filter((item) => (query.entityType ? item.entityType === query.entityType : true));
      for (const target of targets) {
        logs.push(
          ...(await dynamicFormBuilderRepository.listAudits(target.entityType, target.entityId))
        );
      }
    }
    return paginate(logs as unknown as Array<Record<string, unknown>>, query, (item, key) => {
      if (key === 'submittedAt' || key === 'createdAt') {
        return String(item.createdAt ?? '');
      }
      const value = item[key];
      return typeof value === 'number' ? value : String(value ?? '');
    }) as unknown as PageResult<AuditRecord>;
  }

  async getSubmission(formId: string, submissionId: string): Promise<SubmissionRecord> {
    return dynamicFormBuilderRepository.getSubmission(formId, submissionId);
  }
}

export default new DynamicFormBuilderService();
