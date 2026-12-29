import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/services/apiClient'
import { fetchFieldOptions } from '@/services/dynamicFieldOptionsService'

vi.mock('@/services/apiClient', () => ({
  api: { request: vi.fn() },
}))

vi.mock('@/mocks/dynamicFormsApi', () => ({
  fetchFieldOptions: vi.fn(),
  fetchRecordDetail: vi.fn(),
}))

describe('fetchFieldOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses common state, district, and city name fields as labels', async () => {
    vi.mocked(api.request).mockResolvedValue({
      data: {
        success: true,
        message: 'Options loaded',
        data: {
          data: [
            { id: 1, state_name: 'Madhya Pradesh' },
            { id: 2, district_name: 'Dewas' },
            { id: 3, city_name: 'Bagli' },
          ],
        },
      },
    } as never)

    await expect(fetchFieldOptions({ url: '/locations/options' })).resolves.toEqual([
      { label: 'Madhya Pradesh', value: '1' },
      { label: 'Dewas', value: '2' },
      { label: 'Bagli', value: '3' },
    ])
  })
})
