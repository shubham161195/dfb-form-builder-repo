const mockStorage = {
  upload: jest.fn(),
  delete: jest.fn(),
};

const mockCassandraService = {
  isCassandraEnabled: jest.fn(),
  isReady: jest.fn(),
  batch: jest.fn(),
  execute: jest.fn(),
};

jest.mock('@config/storage', () => ({
  getStorageProvider: () => mockStorage,
}));

jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: mockCassandraService,
}));

import type { FormRecord } from '@application/dynamic-form-builder/dynamic-form-builder.types';
import { DynamicFormBuilderRepository } from '@repositories/dynamic-form-builder.repository';

describe('DynamicFormBuilderRepository form JSON persistence', () => {
  const repository = new DynamicFormBuilderRepository();
  const form: FormRecord = {
    id: 'form_123',
    formId: 'employee-information-form',
    name: 'Employee Information',
    version: 0,
    status: 'draft',
    fields: [],
    createdBy: 'admin',
    updatedBy: 'admin',
    createdAt: '2026-10-12T00:00:00.000Z',
    updatedAt: '2026-10-12T00:00:00.000Z',
    publishedAt: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCassandraService.isCassandraEnabled.mockReturnValue(true);
    mockCassandraService.isReady.mockReturnValue(true);
    mockCassandraService.batch.mockResolvedValue(undefined);
    mockStorage.upload.mockResolvedValue({ key: 'forms/employee-information-form.json' });
    mockStorage.delete.mockResolvedValue(true);
  });

  it('creates the draft JSON in forms storage', async () => {
    await repository.createForm(form);

    expect(mockStorage.upload).toHaveBeenCalledWith(
      'forms/employee-information-form.json',
      JSON.stringify(form, null, 2),
      { contentType: 'application/json' }
    );
  });

  it.each(['draft', 'published'] as const)('replaces JSON when saving a %s form', async (status) => {
    const savedForm = { ...form, status };

    await repository.saveForm(savedForm, status);

    expect(mockStorage.upload).toHaveBeenCalledWith(
      'forms/employee-information-form.json',
      JSON.stringify(savedForm, null, 2),
      { contentType: 'application/json' }
    );
  });

  it('writes the published version after its Cassandra version record is saved', async () => {
    const published = {
      ...form,
      status: 'published' as const,
      version: 1,
      publishedAt: '2026-10-12T00:00:00.000Z',
    };
    mockCassandraService.execute
      .mockResolvedValueOnce({ first: () => null })
      .mockResolvedValueOnce({ first: () => ({ '[applied]': true }) })
      .mockResolvedValueOnce({
        first: () => ({ document: JSON.stringify(form) }),
      });

    await repository.savePublishedVersion(published);

    expect(mockStorage.upload).toHaveBeenCalledWith(
      'forms/employee-information-form.json',
      JSON.stringify(published, null, 2),
      { contentType: 'application/json' }
    );
  });

  it('removes the JSON when a form is made inactive', async () => {
    await repository.saveForm({ ...form, status: 'inactive' }, 'published');

    expect(mockStorage.delete).toHaveBeenCalledWith('forms/employee-information-form.json');
    expect(mockStorage.upload).not.toHaveBeenCalled();
  });
});
