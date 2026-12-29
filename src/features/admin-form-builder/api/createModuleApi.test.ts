import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/services/apiClient'
import axios from 'axios'
import { checkModuleExists, createModule, getLatestModuleCreationJob, mapFormJsonFields, ModuleCreationBusyError, waitForModuleCreation } from './createModuleApi'

afterEach(() => vi.restoreAllMocks())

describe('form module API', () => {
  it('maps generated JSON fields to module field names and data types', () => {
    expect(mapFormJsonFields([
      { fieldId: 'employee_name', type: 'text', required: true },
      { fieldId: 'age', type: 'number', required: true },
      { fieldId: 'score', type: 'range', required: false },
      { fieldId: 'is_active', type: 'checkbox' },
      { fieldId: 'notification_channels', type: 'checkbox', options: [
        { label: 'Email', value: 'email' },
        { label: 'SMS', value: 'sms' },
      ], required: false },
    ])).toEqual([
      { name: 'employee_name', type: 'string', required: true },
      { name: 'age', type: 'number', required: true },
      { name: 'score', type: 'number', required: false },
      { name: 'is_active', type: 'boolean', required: true },
      { name: 'notification_channels', type: 'json', required: false },
    ])
  })

  it('normalizes field names to backend-compatible snake_case identifiers', () => {
    expect(mapFormJsonFields([
      { fieldId: 'Employee Name', type: 'text', required: false },
      { fieldId: 'first-name', type: 'email' },
      { fieldId: '2nd Address Line', type: 'text' },
      { fieldId: 'already_valid_2', type: 'text' },
    ])).toEqual([
      { name: 'employee_name', type: 'string', required: false },
      { name: 'first_name', type: 'string', required: true },
      { name: '_2nd_address_line', type: 'string', required: true },
      { name: 'already_valid_2', type: 'string', required: true },
    ])
  })

  // ***** Start Form Builder Testing *****
  it('stores API-backed location selects as text so the store key is saved as entered', () => {
    expect(mapFormJsonFields([
      { fieldId: 'state_id', type: 'select', optionsApiUrl: '/states/active/list' },
      { fieldId: 'district_id', type: 'cascading_select', optionsApiUrl: '/districts/active/list' },
      { fieldId: 'city_id', type: 'cascading-select', optionsApiUrl: 'https://example.com/cities' },
      { fieldId: 'category', type: 'select', options: [{ label: 'Food', value: 'food' }] },
    ])).toEqual([
      { name: 'state_id', type: 'string', required: true },
      { name: 'district_id', type: 'string', required: true },
      { name: 'city_id', type: 'string', required: true },
      { name: 'category', type: 'string', required: true },
    ])
  })

  // ***** Start Form Builder Testing *****
  it('derives required fields from validation rules when required is omitted', () => {
    expect(mapFormJsonFields([
      { fieldId: 'required_name', type: 'text', validations: [{ type: 'required' }] },
      { fieldId: 'optional_code', type: 'hidden', validations: [] },
    ])).toEqual([
      { name: 'required_name', type: 'string', required: true },
      { name: 'optional_code', type: 'string', required: false },
    ])
  })
  // **** End Form Builder Testing ****

  it('stores table fields as JSON for searchable row data', () => {
    expect(mapFormJsonFields([
      {
        fieldId: 'mapping_data',
        type: 'table',
        tableColumns: ['Display Name', 'Price', 'Storage'],
        required: true,
      },
    ])).toEqual([
      { name: 'mapping_data', type: 'json', required: true },
    ])
  })

  it('stores multiselect and multi upload fields as JSON', () => {
    expect(mapFormJsonFields([
      { fieldId: 'multi-select', type: 'multiselect', optionsApiUrl: '/cities/active/list', required: true },
      { fieldId: 'multi-image', type: 'multi-image', required: true },
      { fieldId: 'multi-file', type: 'multi-file', required: false },
    ])).toEqual([
      { name: 'multi_select', type: 'json', required: true },
      { name: 'multi_image', type: 'json', required: true },
      { name: 'multi_file', type: 'json', required: false },
    ])
  })

  it('skips non-data input types when mapping module fields', () => {
    expect(mapFormJsonFields([
      { fieldId: 'full_name', type: 'text', required: true },
      { fieldId: 'save', type: 'submit' },
      { fieldId: 'photo', type: 'image' },
      { fieldId: 'reset_form', type: 'reset' },
      { fieldId: 'action', type: 'button' },
    ])).toEqual([
      { name: 'full_name', type: 'string', required: true },
    ])
  })
  // **** End Form Builder Testing ****

  it('reports form fields that cannot produce valid module field names', () => {
    expect(() => mapFormJsonFields([{ fieldId: '---', type: 'text' }]))
      .toThrow('Field name "---" cannot be converted to a valid module field name')
  })

  it('posts the requested payload to forms/module_creation', async () => {
    const request = vi.spyOn(api, 'request').mockResolvedValue({
      data: { success: true, message: 'queued', data: { job_id: 'job-1', module_name: 'employeeInformation', status: 'queued' } },
    } as never)
    const payload = {
      module_name: 'employeeInformation',
      form_id: 'form-1',
      fields: [{ name: 'employee_name', type: 'string' as const, required: true }],
    }

    await createModule(payload)

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'POST',
      url: '/forms/module_creation',
      data: payload,
    }))
  })

  it('turns an active-job conflict into a busy error for the wait-or-stop popup', async () => {
    const activeJob = { job_id: 'job-1', module_name: 'employeeInformation', status: 'running' as const, created_at: '', updated_at: '', status_url: '', fields_list: [] }
    vi.spyOn(api, 'request').mockRejectedValue(new axios.AxiosError(
      'conflict',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 409,
        data: { success: false, message: 'busy', errors: { code: 'MODULE_CREATION_ACTIVE', active_job: activeJob } },
        statusText: 'Conflict',
        headers: {},
        config: {},
      } as never,
    ))

    await expect(createModule({
      module_name: 'vendorManagement',
      form_id: 'form-2',
      fields: [{ name: 'name', type: 'string', required: true }],
      replace_active_job: true,
    })).rejects.toBeInstanceOf(ModuleCreationBusyError)
  })

  it('checks module existence through the backend', async () => {
    const request = vi.spyOn(api, 'request').mockResolvedValue({
      data: { success: true, message: 'checked', data: { module_name: 'employeeInformation', exists: true } },
    } as never)

    await expect(checkModuleExists('employeeInformation')).resolves.toBe(true)

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'GET',
      url: '/forms/module_creation/exists',
      params: { module_name: 'employeeInformation' },
    }))
  })

  it('restores the latest module job using its normalized module name', async () => {
    const job = { job_id: 'job-1', module_name: 'employeeInformation', status: 'completed' as const }
    const request = vi.spyOn(api, 'request').mockResolvedValue({
      data: { success: true, message: 'status retrieved', data: { module_name: 'employeeInformation', job } },
    } as never)

    await expect(getLatestModuleCreationJob('form-1', 'employeeInformation')).resolves.toMatchObject(job)

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'GET',
      url: '/forms/module_creation/status',
      params: { module_name: 'employeeInformation', form_id: 'form-1' },
    }))
  })

  it('polls the job status endpoint until backend generation completes', async () => {
    const responses = [
      { job_id: 'job-1', module_name: 'employeeInformation', status: 'queued' },
      { job_id: 'job-1', module_name: 'employeeInformation', status: 'completed' },
    ]
    const request = vi.spyOn(api, 'request').mockImplementation(async () => ({
      data: { success: true, message: 'ok', data: responses.shift() },
    }) as never)

    const job = await waitForModuleCreation('job-1', { pollIntervalMs: 0, timeoutMs: 100 })

    expect(job.status).toBe('completed')
    expect(request).toHaveBeenCalledTimes(2)
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({
      method: 'GET',
      url: '/forms/module_creation/job-1',
    }))
  })
})