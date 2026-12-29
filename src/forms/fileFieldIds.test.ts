import { describe, expect, it } from 'vitest'
import { mapFileFieldsForSubmit } from '@/forms/fileFieldIds'
import type { DynamicFieldConfig, DynamicUploadedFile } from '@/forms/dynamicFormTypes'

describe('mapFileFieldsForSubmit', () => {
  it('omits an empty standalone optional file field', () => {
    const fields: DynamicFieldConfig[] = [
      { name: 'profile_photo', label: 'Profile photo', type: 'file' },
    ]

    expect(mapFileFieldsForSubmit(fields, { profile_photo: [] })).toEqual({})
  })

  it('maps a successful standalone file upload to its URL', () => {
    const fields: DynamicFieldConfig[] = [
      { name: 'profile_photo', label: 'Profile photo', type: 'file' },
    ]
    const uploaded: DynamicUploadedFile[] = [
      {
        id: 'file-1',
        name: 'profile.png',
        type: 'image/png',
        url: '/uploads/profile.png',
        status: 'success',
      },
    ]

    expect(mapFileFieldsForSubmit(fields, { profile_photo: uploaded })).toEqual({
      profile_photo: '/uploads/profile.png',
    })
  })
})
