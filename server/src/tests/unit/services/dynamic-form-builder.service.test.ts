jest.mock('@repositories/dynamic-form-builder.repository', () => ({
  __esModule: true,
  default: {
    createAudit: jest.fn(),
    createForm: jest.fn(),
    createSubmission: jest.fn(),
    getCatalog: jest.fn(),
    getCatalogByCode: jest.fn(),
    getForm: jest.fn(),
    getPublishedForm: jest.fn(),
    listCatalog: jest.fn(),
    listForms: jest.fn(),
    listSubmissions: jest.fn(),
    listAudits: jest.fn(),
    newId: jest.fn((prefix: string) => `${prefix}_test`),
    createCatalog: jest.fn(async (_kind: string, record: unknown) => record),
    saveCatalog: jest.fn(),
    saveForm: jest.fn(),
    savePublishedVersion: jest.fn(),
    deleteCatalog: jest.fn(),
    deleteForm: jest.fn(),
    listFormVersions: jest.fn(),
  },
}));

import dynamicFormBuilderRepository from '@repositories/dynamic-form-builder.repository';
import dynamicFormBuilderService from '@services/dynamic-form-builder.service';
import type {
  FormRecord,
  ValidationRecord,
} from '@application/dynamic-form-builder/dynamic-form-builder.types';

const repository = jest.mocked(dynamicFormBuilderRepository);

describe('DynamicFormBuilderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    repository.listCatalog.mockResolvedValue([]);
  });

  it('persists Form ID and SEO metadata when creating a form', async () => {
    repository.createForm.mockImplementation(async (form) => form);
    const seo = { enabled: true, title: 'Employees', description: 'Employee records', keywords: 'staff' };

    const result = await dynamicFormBuilderService.createForm({
      formId: 'employee-information-form',
      name: 'Employee Information',
      description: 'Employee records',
      moduleUrl: '/admin/employee-informations',
      seo,
      fields: [],
    }, 'admin-1');

    expect(repository.createForm).toHaveBeenCalledWith(expect.objectContaining({
      formId: 'employee-information-form',
      description: 'Employee records',
      moduleUrl: '/admin/employee-informations',
      seo,
    }));
    expect(result.seo).toEqual(seo);
  });

  it('accepts and persists API-backed cascading select fields', async () => {
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind !== 'input-type') return null;
      return {
        id: `input_${code}`,
        code,
        label: code,
        description: '',
        icon: '',
        supportedAttributes: [],
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });
    repository.createForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.createForm({
      name: 'Locations',
      moduleUrl: '/admin/locations',
      fields: [
        { fieldId: 'state_id', type: 'select', label: 'States', required: true, validations: [], optionsApiUrl: '/states/active/list' },
        { fieldId: 'district_id', type: 'cascading-select', label: 'District', required: true, validations: [], parentFieldId: 'state_id', optionsApiUrl: '/districts/active/list' },
        { fieldId: 'city_id', type: 'cascading-select', label: 'City', required: true, validations: [], parentFieldId: 'district_id', optionsApiUrl: '/cities/active/list' },
      ],
    }, 'admin-1');

    expect(result.moduleUrl).toBe('/admin/locations');
    expect(repository.createForm).toHaveBeenCalledWith(expect.objectContaining({
      fields: expect.arrayContaining([
        expect.objectContaining({ fieldId: 'district_id', parentFieldId: 'state_id', optionsApiUrl: '/districts/active/list' }),
        expect.objectContaining({ fieldId: 'city_id', parentFieldId: 'district_id', optionsApiUrl: '/cities/active/list' }),
      ]),
    }));
  });

  it('accepts an options API on a multiselect field', async () => {
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind !== 'input-type') return null;
      return {
        id: `input_${code}`,
        code,
        label: code,
        description: '',
        icon: '',
        supportedAttributes: ['options'],
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });
    repository.createForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.createForm({
      name: 'Tags',
      moduleUrl: '/admin/tags',
      fields: [
        {
          fieldId: 'tag_ids',
          type: 'multiselect',
          label: 'Tags',
          required: false,
          validations: [],
          optionsApiUrl: '/tags/active/list',
        },
      ],
    }, 'admin-1');

    expect(result.fields[0]).toMatchObject({
      type: 'multiselect',
      optionsApiUrl: '/tags/active/list',
    });
  });

  it('accepts showInList on form fields without requiring a per-input-type attribute', async () => {
    repository.listCatalog.mockImplementation(async (kind) => {
      if (kind !== 'input-type') return [];
      return [{
        id: 'input_multi-image',
        code: 'multi-image',
        label: 'Multi image',
        description: '',
        icon: '',
        supportedAttributes: ['placeholder', 'className'],
        active: true,
        createdAt: '',
        updatedAt: '',
      }] as never;
    });
    repository.saveCatalog.mockImplementation(async (record) => record);
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind !== 'input-type') return null;
      return {
        id: `input_${code}`,
        code,
        label: code,
        description: '',
        icon: '',
        supportedAttributes: code === 'multi-image'
          ? ['placeholder', 'className', 'showInList']
          : [],
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });
    repository.createForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.createForm({
      name: 'Listing visibility',
      moduleUrl: '/admin/listing-visibility',
      fields: [{
        fieldId: 'visible_field',
        type: 'text',
        label: 'Visible',
        required: false,
        validations: [],
      }, {
        fieldId: 'gallery',
        type: 'multi-image',
        label: 'Gallery',
        required: false,
        validations: [],
        showInList: false,
      }],
    }, 'admin-1');

    expect(result.fields[1]).toMatchObject({ fieldId: 'gallery', showInList: false });
  });

  it('requires table fields to define tableColumns and accepts table row JSON on submit', async () => {
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind !== 'input-type') return null;
      return {
        id: `input_${code}`,
        code,
        label: code,
        description: '',
        icon: '',
        supportedAttributes: code === 'table' ? ['tableColumns'] : [],
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });
    repository.createForm.mockImplementation(async (form) => form);
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_table',
      name: 'Plans',
      version: 1,
      status: 'published',
      fields: [{
        fieldId: 'mapping_data',
        type: 'table',
        label: 'Mapping data',
        required: true,
        validations: [],
        tableColumns: ['Display Name', 'Price', 'Storage'],
      }],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    });
    repository.createSubmission.mockImplementation(async (submission) => submission);

    await expect(
      dynamicFormBuilderService.createForm({
        name: 'Plans',
        moduleUrl: '/admin/plans',
        fields: [{
          fieldId: 'mapping_data',
          type: 'table',
          label: 'Mapping data',
          required: true,
          validations: [],
        }],
      }, 'admin-1'),
    ).rejects.toThrow('Table fields require at least one column in tableColumns.');

    await dynamicFormBuilderService.createForm({
      name: 'Plans',
      moduleUrl: '/admin/plans',
      fields: [{
        fieldId: 'mapping_data',
        type: 'table',
        label: 'Mapping data',
        required: true,
        validations: [],
        tableColumns: ['Display Name', 'Price', 'Storage'],
      }],
    }, 'admin-1');

    const result = await dynamicFormBuilderService.submitForm(
      'form_table',
      {
        mapping_data: [
          { display_name: 'Small', price: '100', storage: '100' },
          { display_name: 'Midium', price: '150', storage: '120' },
        ],
      },
      'user-1',
    );

    expect(result.data.mapping_data).toEqual([
      { display_name: 'Small', price: '100', storage: '100' },
      { display_name: 'Midium', price: '150', storage: '120' },
    ]);

    repository.getCatalogByCode.mockReset();
  });

  it('preserves Form ID and SEO metadata when updating a draft without those fields', async () => {
    const existing: FormRecord = {
      id: 'form_1',
      formId: 'employee-information-form',
      name: 'Employee Information',
      description: 'Employee records',
      seo: { enabled: true, title: 'Employees', description: 'Employee records', keywords: 'staff' },
      version: 0,
      status: 'draft',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '',
      updatedAt: '',
      publishedAt: null,
    };
    repository.getForm.mockResolvedValue(existing);
    repository.saveForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.updateForm('form_1', { name: existing.name, fields: [] }, 'admin-1');

    expect(result.formId).toBe(existing.formId);
    expect(result.seo).toEqual(existing.seo);
  });

  it('toggles catalog status without deleting and records an audit event', async () => {
    const current = {
      id: 'input_type_1',
      code: 'text',
      label: 'Text',
      description: '',
      icon: '',
      supportedAttributes: [],
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    repository.getCatalog.mockResolvedValue(current as never);
    repository.saveCatalog.mockImplementation(async (record) => record as never);

    const result = await dynamicFormBuilderService.setCatalogStatus(
      'input-type',
      current.id,
      'inactive',
      'admin-1'
    );

    expect(result.active).toBe(false);
    expect(repository.saveCatalog).toHaveBeenCalledWith(expect.objectContaining({ active: false }));
    expect(repository.createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DEACTIVATE', entityId: current.id, userId: 'admin-1' })
    );
  });

  it('hard-deletes a catalog record and audits the removal', async () => {
    const current = {
      id: 'input_type_1',
      code: 'text',
      label: 'Text',
      description: '',
      icon: '',
      supportedAttributes: [],
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    repository.deleteCatalog.mockResolvedValue(current as never);

    const result = await dynamicFormBuilderService.hardDeleteCatalog(
      'input-type',
      current.id,
      'admin-1'
    );

    expect(result.id).toBe(current.id);
    expect(repository.deleteCatalog).toHaveBeenCalledWith('input-type', current.id);
    expect(repository.createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'DELETE', entityId: current.id, userId: 'admin-1' })
    );
  });

  it('reactivates an inactive form to published when a version exists', async () => {
    const inactive: FormRecord = {
      id: 'form_1',
      name: 'Contact',
      version: 2,
      status: 'inactive',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-01-02T00:00:00.000Z',
    };
    repository.getForm.mockResolvedValue(inactive);
    repository.saveForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.setFormStatus(inactive.id, 'active', 'admin-1');

    expect(result.status).toBe('published');
    expect(repository.saveForm).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'published' }),
      'inactive'
    );
  });

  it('publishes a new immutable version with snapshots of referenced masters', async () => {
    const draft: FormRecord = {
      id: 'form_1',
      name: 'Contact',
      version: 0,
      status: 'draft',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: null,
    };
    repository.getForm.mockResolvedValue(draft);
    repository.savePublishedVersion.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.publishForm(draft.id, 'admin-1');

    expect(result.status).toBe('published');
    expect(result.version).toBe(1);
    expect(result.publishedAt).toBeTruthy();
    expect(repository.savePublishedVersion).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'published',
        version: 1,
        inputTypesSnapshot: {},
        validationRulesSnapshot: {},
      })
    );
    expect(repository.createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PUBLISH' })
    );
  });

  it('starts the next draft from the latest immutable published version', async () => {
    const published: FormRecord = {
      id: 'form_1',
      name: 'Contact',
      version: 2,
      status: 'published',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    };
    repository.getForm.mockResolvedValue(published);
    repository.getPublishedForm.mockResolvedValue(published);
    repository.saveForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.createNextDraft(published.id, 'admin-1');

    expect(result.status).toBe('draft');
    expect(result.version).toBe(2);
    expect(repository.saveForm).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'draft' }),
      'published'
    );
    expect(repository.createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'START_DRAFT' })
    );
  });

  it('serves the last published snapshot publicly while a newer draft is being edited', async () => {
    repository.getForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact draft',
      version: 2,
      status: 'draft',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-02-01T00:00:00.000Z',
      publishedAt: null,
    });
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact',
      version: 2,
      status: 'published',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-01-01T00:00:00.000Z',
    });

    const result = await dynamicFormBuilderService.getForm('form_1');

    expect(result.status).toBe('published');
    expect(repository.getPublishedForm).toHaveBeenCalledWith('form_1');
  });

  it('rejects malformed submission data using the published validation snapshot', async () => {
    const validation: ValidationRecord = {
      id: 'validation_1',
      code: 'minlength',
      label: 'Minimum Length',
      dataType: 'number',
      configSchema: { value: { type: 'number', required: true } },
      message: 'Minimum length is {value}',
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact',
      version: 2,
      status: 'published',
      fields: [
        {
          fieldId: 'name',
          type: 'text',
          label: 'Name',
          required: true,
          validations: [{ type: 'minlength', value: 3 }],
        },
      ],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
      inputTypesSnapshot: {},
      validationRulesSnapshot: { minlength: validation },
    });

    await expect(
      dynamicFormBuilderService.submitForm('form_1', { name: 'Jo' }, 'user-1')
    ).rejects.toThrow('Submission data failed form validation.');
    expect(repository.createSubmission).not.toHaveBeenCalled();
  });

  it('rejects rules whose parameter schema is incompatible with the field type', async () => {
    repository.getCatalogByCode.mockImplementation(async (_kind, code) => {
      if (code === 'text') {
        return {
          id: 'input_type_1',
          code: 'text',
          label: 'Text',
          description: '',
          icon: '',
          supportedAttributes: [],
          active: true,
          createdAt: '',
          updatedAt: '',
        } as never;
      }
      return {
        id: 'validation_1',
        code: 'minlength',
        label: 'Minimum Length',
        dataType: 'number',
        configSchema: { value: { type: 'string', required: true } },
        message: 'Minimum length is {value}',
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });

    await expect(
      dynamicFormBuilderService.createForm(
        {
          name: 'Contact',
          fields: [
            {
              fieldId: 'name',
              type: 'text',
              label: 'Name',
              required: false,
              validations: [{ type: 'minlength', value: 3 }],
            },
          ],
        },
        'admin-1'
      )
    ).rejects.toThrow("Validation 'minlength' must declare a 'number' value in configSchema.");
    expect(repository.createForm).not.toHaveBeenCalled();
  });

  it('accepts applicable string and numeric input types with parameterized and built-in validations', async () => {
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind === 'input-type') {
        return {
          id: `input_${code}`,
          code,
          label: code,
          description: '',
          icon: '',
          supportedAttributes: [],
          active: true,
          createdAt: '',
          updatedAt: '',
        } as never;
      }

      const parameterTypes: Record<string, string> = {
        minlength: 'number',
        pattern: 'string',
        min: 'number',
      };
      const parameterType = parameterTypes[code];
      return {
        id: `validation_${code}`,
        code,
        label: code,
        dataType: parameterType ? parameterType : 'string',
        configSchema: parameterType
          ? { value: { type: parameterType, required: true } }
          : {},
        message: `${code} failed`,
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });
    repository.createForm.mockImplementation(async (form) => form);

    await dynamicFormBuilderService.createForm({
      name: 'Input validation coverage',
      moduleUrl: '/admin/input-validation-coverages',
      fields: [
        {
          fieldId: 'phone',
          type: 'tel',
          label: 'Phone',
          required: false,
          validations: [{ type: 'minlength', value: 8 }],
        },
        {
          fieldId: 'search_query',
          type: 'search',
          label: 'Search',
          required: false,
          validations: [{ type: 'pattern', value: '^[a-z]+$' }],
        },
        {
          fieldId: 'email_address',
          type: 'email',
          label: 'Email',
          required: false,
          validations: [{ type: 'email' }],
        },
        {
          fieldId: 'score',
          type: 'range',
          label: 'Score',
          required: false,
          validations: [{ type: 'min', value: 1 }],
        },
      ],
    }, 'admin-1');

    expect(repository.createForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Input validation coverage' })
    );
  });

  it('stores a valid submission against the exact published version', async () => {
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact',
      version: 3,
      status: 'published',
      fields: [{ fieldId: 'name', type: 'text', label: 'Name', required: true, validations: [] }],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    });
    repository.createSubmission.mockImplementation(async (submission) => submission);

    const result = await dynamicFormBuilderService.submitForm('form_1', { name: 'John' }, 'user-1');

    expect(result.formVersion).toBe(3);
    expect(result.data).toEqual({ name: 'John' });
    expect(result.submittedBy).toBe('user-1');
  });

  it('publishes the next version when a published form is edited', async () => {
    repository.getForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact',
      version: 1,
      status: 'published',
      fields: [],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    });
    repository.savePublishedVersion.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.updateForm(
      'form_1',
      { name: 'Changed', fields: [] },
      'admin-1'
    );

    expect(result.status).toBe('published');
    expect(result.version).toBe(2);
    expect(result.name).toBe('Changed');
    expect(repository.savePublishedVersion).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Changed', version: 2, status: 'published' })
    );
    expect(repository.saveForm).not.toHaveBeenCalled();
  });

  it('rejects a text field that still carries an options API URL', async () => {
    repository.getCatalogByCode.mockResolvedValue({
      id: 'input_text',
      code: 'text',
      label: 'Text',
      description: '',
      icon: '',
      supportedAttributes: ['placeholder'],
      active: true,
      createdAt: '',
      updatedAt: '',
    } as never);

    await expect(
      dynamicFormBuilderService.createForm(
        {
          name: 'Contact',
          moduleUrl: '/admin/contacts',
          fields: [
            {
              fieldId: 'name',
              type: 'text',
              label: 'Name',
              required: false,
              validations: [],
              optionsApiUrl: '/states/active/list',
            },
          ],
        },
        'admin-1'
      )
    ).rejects.toThrow("Attribute 'optionsApiUrl' is not supported by input type 'text'.");
  });

  it('accepts multiselect and multi-upload arrays and still accepts a single file URL', async () => {
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_1',
      name: 'Uploads',
      version: 1,
      status: 'published',
      fields: [
        { fieldId: 'tags', type: 'multiselect', label: 'Tags', required: true, validations: [], options: ['a', 'b'] },
        { fieldId: 'photos', type: 'multi-image', label: 'Photos', required: true, validations: [] },
        { fieldId: 'docs', type: 'multi-file', label: 'Docs', required: false, validations: [] },
        { fieldId: 'logo', type: 'file', label: 'Logo', required: false, validations: [] },
      ],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    });
    repository.createSubmission.mockImplementation(async (submission) => submission);

    await expect(
      dynamicFormBuilderService.submitForm(
        'form_1',
        {
          tags: [],
          photos: [{ url: 'https://cdn.example.com/a.png' }],
          docs: [],
          logo: 'https://cdn.example.com/logo.png',
        },
        'user-1'
      )
    ).rejects.toThrow('Submission data failed form validation.');

    const result = await dynamicFormBuilderService.submitForm(
      'form_1',
      {
        tags: ['a', 'b'],
        photos: [{ url: 'https://cdn.example.com/a.png' }],
        docs: [{ url: 'https://cdn.example.com/a.pdf', name: 'a.pdf' }],
        logo: 'https://cdn.example.com/logo.png',
      },
      'user-1'
    );

    expect(result.data).toMatchObject({
      tags: ['a', 'b'],
      logo: 'https://cdn.example.com/logo.png',
    });
    expect(repository.createSubmission).toHaveBeenCalledTimes(1);
  });

  it('rejects blank, unchecked, and non-string submission values', async () => {
    const phoneRule: ValidationRecord = {
      id: 'validation_phone',
      code: 'phone',
      label: 'Phone',
      dataType: 'string',
      configSchema: {},
      message: 'Enter a 10-digit phone number',
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    repository.getPublishedForm.mockResolvedValue({
      id: 'form_1',
      name: 'Contact',
      version: 1,
      status: 'published',
      fields: [
        { fieldId: 'name', type: 'text', label: 'Name', required: true, validations: [] },
        { fieldId: 'agree', type: 'checkbox', label: 'Agree', required: true, validations: [] },
        { fieldId: 'phone', type: 'tel', label: 'Phone', required: false, validations: [{ type: 'phone' }] },
        { fieldId: 'qty', type: 'number', label: 'Quantity', required: false, validations: [{ type: 'integer' }] },
      ],
      createdBy: 'admin-1',
      updatedBy: 'admin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
      validationRulesSnapshot: {
        phone: phoneRule,
        integer: { ...phoneRule, id: 'validation_integer', code: 'integer', message: 'Enter a whole number' },
      },
    });

    await expect(
      dynamicFormBuilderService.submitForm(
        'form_1',
        { name: '   ', agree: false, phone: '12345', qty: 1.5 },
        'user-1'
      )
    ).rejects.toThrow('Submission data failed form validation.');

    await expect(
      dynamicFormBuilderService.submitForm(
        'form_1',
        { name: 'Ada', agree: false, phone: 9876543210, qty: 2 },
        'user-1'
      )
    ).rejects.toThrow('Submission data failed form validation.');
    expect(repository.createSubmission).not.toHaveBeenCalled();
  });

  it('stores custom CSS and field event scripts from the JavaScript events catalog', async () => {
    repository.listCatalog.mockResolvedValue([]);
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind === 'input-type') {
        return {
          id: `input_${code}`,
          code,
          label: code,
          description: '',
          icon: '',
          supportedAttributes: ['className'],
          active: true,
          createdAt: '',
          updatedAt: '',
        } as never;
      }
      if (kind === 'js-event' && code === 'onchange') {
        return {
          id: 'js_event_test',
          code: 'onchange',
          label: 'Change',
          description: 'Value changed',
          eventName: 'change',
          applicableInputTypes: ['text'],
          active: true,
          createdAt: '',
          updatedAt: '',
        } as never;
      }
      return null;
    });
    repository.createForm.mockImplementation(async (form) => form);

    const result = await dynamicFormBuilderService.createForm({
      name: 'Styled',
      moduleUrl: '/admin/styled-forms',
      customCss: '.title { color: navy; }',
      fields: [{
        fieldId: 'email',
        type: 'text',
        label: 'Email',
        required: false,
        validations: [],
        events: [{ code: 'onchange', script: 'field.style.outline = "1px solid navy"' }],
      }],
    }, 'admin-1');

    expect(result.customCss).toBe('.title { color: navy; }');
    expect(result.fields[0].events).toEqual([
      { code: 'onchange', script: 'field.style.outline = "1px solid navy"' },
    ]);
  });

  it('rejects custom CSS and event scripts that can escape the form', async () => {
    repository.listCatalog.mockResolvedValue([]);
    repository.getCatalogByCode.mockImplementation(async (kind, code) => {
      if (kind !== 'input-type') return null;
      return {
        id: `input_${code}`,
        code,
        label: code,
        description: '',
        icon: '',
        supportedAttributes: [],
        active: true,
        createdAt: '',
        updatedAt: '',
      } as never;
    });

    await expect(dynamicFormBuilderService.createForm({
      name: 'Unsafe CSS',
      moduleUrl: '/admin/unsafe-css',
      customCss: '@import url("https://evil.example/x.css");',
      fields: [],
    }, 'admin-1')).rejects.toThrow('Custom CSS cannot include imports');

    await expect(dynamicFormBuilderService.createForm({
      name: 'Unsafe script',
      moduleUrl: '/admin/unsafe-script',
      fields: [{
        fieldId: 'email',
        type: 'text',
        label: 'Email',
        required: false,
        validations: [],
        events: [{ code: 'onclick', script: 'eval("alert(1)")' }],
      }],
    }, 'admin-1')).rejects.toThrow('Event script cannot use eval');
    expect(repository.createForm).not.toHaveBeenCalled();
  });

  it('creates a JavaScript event without a built-in event list', async () => {
    const created = await dynamicFormBuilderService.createJsEvent({
      code: 'oninput',
      label: 'Input',
      description: 'Each keystroke',
      applicableInputTypes: [],
      active: true,
    }, 'admin-1');

    expect(created).toEqual(expect.objectContaining({
      id: 'js_event_test',
      code: 'oninput',
      eventName: 'input',
      active: true,
    }));
    expect(repository.createCatalog).toHaveBeenCalledWith('js-event', expect.objectContaining({ code: 'oninput' }));
  });
});
