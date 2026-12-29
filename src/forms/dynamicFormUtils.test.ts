import { describe, expect, it, vi } from 'vitest'
import { buildDefaultValues, generateZodSchema, isFieldRequired, isFieldVisible, normalizeOptionalByteSize, resolveFileAccept } from '@/forms/dynamicFormUtils'
import { VALIDATION_MESSAGES } from '@/forms/validationMessages'

const REGISTRY = {
  email: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
  gstin: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$',
  phone: '^[0-9]{10}$',
}

describe('generateZodSchema', () => {
  // ***** Start Form Builder Testing *****
  it('uses the message belonging to the failed validation rule', () => {
    const schema = generateZodSchema([
      {
        name: 'full_name',
        label: 'Full Name',
        type: 'text',
        validations: {
          required: true,
          minLength: 3,
          maxLength: 50,
          ruleMessages: {
            required: 'Name is required',
            minLength: 'Name must be at least 3 characters',
            maxLength: 'Name must be at most 50 characters',
          },
        },
      },
      {
        name: 'age_years',
        label: 'Age',
        type: 'number',
        validations: {
          required: true,
          integer: true,
          min: 18,
          max: 65,
          ruleMessages: {
            required: 'Age is required',
            integer: 'Age must be a whole number',
            min: 'Age must be at least 18',
            max: 'Age must be at most 65',
          },
        },
      },
    ])

    const missingValues = schema.safeParse({ full_name: '', age_years: '' })
    expect(missingValues.success).toBe(false)
    if (!missingValues.success) {
      expect(missingValues.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: ['full_name'], message: 'Name is required' }),
          expect.objectContaining({ path: ['age_years'], message: 'Age is required' }),
        ]),
      )
    }

    const invalidValues = schema.safeParse({ full_name: 'A'.repeat(51), age_years: 17 })
    expect(invalidValues.success).toBe(false)
    if (!invalidValues.success) {
      expect(invalidValues.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: ['full_name'], message: 'Name must be at most 50 characters' }),
          expect.objectContaining({ path: ['age_years'], message: 'Age must be at least 18' }),
        ]),
      )
    }
  })
  // **** End Form Builder Testing ****

  it('starts table fields with one empty row matching configured columns', () => {
    const values = buildDefaultValues([
      {
        name: 'mapping_data',
        label: 'Mapping data',
        type: 'table',
        tableColumns: ['Display Name', 'Price', 'Storage'],
      },
    ])

    expect(values.mapping_data).toEqual([
      { display_name: '', price: '', storage: '' },
    ])
  })

  it('restores saved table row data when editing', () => {
    const values = buildDefaultValues([
      {
        name: 'table',
        label: 'Product table',
        type: 'table',
        tableColumns: ['Name', 'Price', 'Qty'],
      },
    ], {
      table: [{ name: 'Widget', price: '25', qty: '3' }],
    })

    expect(values.table).toEqual([{ name: 'Widget', price: '25', qty: '3' }])
  })

  it('uses schema values as defaults for form fields', () => {
    const values = buildDefaultValues([
      {
        name: 'productName',
        label: 'Product name',
        type: 'text',
        value: 'Signature Roast',
      },
      {
        name: 'variants',
        label: 'Variants',
        type: 'field-array',
        value: [{ size: 'M', price: 4.5 }],
      },
    ])

    expect(values.productName).toBe('Signature Roast')
    expect(values.variants).toEqual([{ size: 'M', price: 4.5 }])
  })

  it('restores single and multiple uploaded files as thumbnail rows', () => {
    const values = buildDefaultValues([
      { name: 'logo', label: 'Logo', type: 'file' },
      { name: 'photos', label: 'Photos', type: 'multi-image' },
      { name: 'docs', label: 'Docs', type: 'multi-file' },
      { name: 'image_id', label: 'Image id', type: 'file' },
    ], {
      logo: 'https://cdn.example.com/logo.png',
      photos: ['/uploads/one.jpg', { id: '2', url: '/uploads/two.webp', name: 'two.webp' }],
      docs: [{ id: '9', url: '/uploads/notes.pdf', name: 'notes.pdf', type: 'application/pdf' }],
      image_id: 15,
    })

    expect(values.logo).toEqual([
      expect.objectContaining({ url: 'https://cdn.example.com/logo.png', type: 'image/*', status: 'success' }),
    ])
    expect(values.photos).toEqual([
      expect.objectContaining({ url: '/uploads/one.jpg', type: 'image/*' }),
      expect.objectContaining({ id: '2', url: '/uploads/two.webp', type: 'image/*' }),
    ])
    expect(values.docs).toEqual([
      expect.objectContaining({ id: '9', name: 'notes.pdf', type: 'application/pdf' }),
    ])
    expect(values.image_id).toBe(15)
  })

  it('normalizes numeric select defaults to the string values used by select controls', () => {
    const fields = [
      { name: 'state_id', label: 'State', type: 'select' as const },
      { name: 'district_id', label: 'District', type: 'cascading_select' as const },
      { name: 'roles', label: 'Roles', type: 'multi-select' as const },
    ]
    const values = buildDefaultValues(fields, {
      state_id: 1,
      district_id: 12,
      roles: [3, 'admin'],
    })

    expect(values).toEqual({
      state_id: '1',
      district_id: '12',
      roles: ['3', 'admin'],
    })
    expect(generateZodSchema(fields).safeParse(values).success).toBe(true)
  })

  it('uses an array default and requires at least one choice for checkbox groups', () => {
    const field = {
      name: 'notification_channels',
      label: 'Notification channels',
      type: 'checkbox' as const,
      options: [
        { label: 'Email', value: 'email' },
        { label: 'SMS', value: 'sms' },
      ],
      validations: { required: true },
    }

    expect(buildDefaultValues([field]).notification_channels).toEqual([])

    const schema = generateZodSchema([field])
    expect(schema.safeParse({ notification_channels: [] }).success).toBe(false)
    expect(schema.safeParse({ notification_channels: ['email', 'sms'] }).success).toBe(true)
  })

  // ***** Start Form Builder Testing_5_11 *****
  it('accepts empty optional formatted fields but still validates non-empty and required values', () => {
    const schema = generateZodSchema([
      { name: 'email', label: 'Email', type: 'email', validations: { patternKey: 'email' } },
      { name: 'website', label: 'Website', type: 'url', validations: { pattern: '^https?://.+' } },
      { name: 'phone', label: 'Phone', type: 'tel', validations: { patternKey: 'phone' } },
      { name: 'password', label: 'Password', type: 'password', validations: { minLength: 8 } },
      { name: 'color', label: 'Color', type: 'color' },
      { name: 'required_name', label: 'Required name', type: 'text', validations: { required: true, minLength: 2 } },
    ])

    expect(schema.safeParse({
      email: '',
      website: '',
      phone: '',
      password: '',
      color: '',
      required_name: '',
    }).success).toBe(false)

    const optionalValues = schema.safeParse({
      email: '',
      website: '',
      phone: '',
      password: '',
      color: '',
      required_name: 'Valid',
    })
    expect(optionalValues.success).toBe(true)

    expect(schema.safeParse({
      email: 'not-an-email',
      website: '',
      phone: '',
      password: '',
      color: '',
      required_name: 'Valid',
    }).success).toBe(false)
  })

  it('normalizes empty defaults and values for file, checkbox, and color controls', async () => {
    const fields = [
      { name: 'attachment', label: 'Attachment', type: 'file' as const, defaultValue: '' },
      {
        name: 'interests',
        label: 'Interests',
        type: 'checkbox' as const,
        defaultValue: '',
        options: [{ label: 'Coffee', value: 'coffee' }],
      },
      { name: 'accepted', label: 'Accepted', type: 'checkbox' as const, defaultValue: '' },
      { name: 'theme', label: 'Theme', type: 'color' as const, defaultValue: '' },
    ]

    expect(buildDefaultValues(fields)).toEqual({
      attachment: [],
      interests: [],
      accepted: false,
      theme: '#000000',
    })
    expect(await generateZodSchema(fields).safeParseAsync({
      attachment: '',
      interests: '',
      accepted: '',
      theme: '',
    })).toMatchObject({ success: true })
  })
  // **** End Form Builder Testing_5_11 ****

  it('builds recursive schemas for field arrays with required validation', () => {
    const schema = generateZodSchema([
      {
        name: 'variants',
        label: 'Variants',
        type: 'field-array',
        validations: { required: true },
        subFields: [
          {
            name: 'size',
            label: 'Size',
            type: 'text',
            validations: { required: true },
          },
          {
            name: 'price',
            label: 'Price',
            type: 'number',
            validations: { required: true },
          },
        ],
      },
    ])

    const validResult = schema.safeParse({ variants: [{ size: 'M', price: 4.5 }] })
    expect(validResult.success).toBe(true)

    const emptyResult = schema.safeParse({ variants: [] })
    expect(emptyResult.success).toBe(false)
    if (!emptyResult.success) {
      expect(emptyResult.error.issues.some((issue) => issue.path.join('.') === 'variants')).toBe(true)
    }
  })

  it('resolves patternKey against the validation registry', () => {
    const schema = generateZodSchema(
      [
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          validations: { required: true, patternKey: 'email', customErrorMessage: 'Invalid email' },
        },
        {
          name: 'gstin',
          label: 'GSTIN',
          type: 'text',
          validations: { required: true, patternKey: 'gstin' },
        },
      ],
      REGISTRY,
    )

    expect(schema.safeParse({ email: 'a@b.com', gstin: '22AAAAA0000A1Z5' }).success).toBe(true)
    expect(schema.safeParse({ email: 'bad', gstin: '22AAAAA0000A1Z5' }).success).toBe(false)
    expect(schema.safeParse({ email: 'a@b.com', gstin: 'invalid' }).success).toBe(false)
  })

  it('falls back to inline pattern when patternKey is not used', () => {
    const schema = generateZodSchema([
      {
        name: 'code',
        label: 'Code',
        type: 'text',
        validations: { required: true, pattern: '^[A-Z]{3}$', customErrorMessage: 'Bad code' },
      },
    ])

    expect(schema.safeParse({ code: 'ABC' }).success).toBe(true)
    expect(schema.safeParse({ code: 'ab' }).success).toBe(false)
  })

  it('warns in dev when a patternKey has no matching registry entry, instead of silently skipping it', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const schema = generateZodSchema(
      [
        {
          name: 'contact_no',
          label: 'Contact number',
          type: 'text',
          validations: { required: true, patternKey: 'not-in-registry' },
        },
      ],
      REGISTRY,
    )

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('not-in-registry'))
    // The unresolved pattern isn't enforced — this documents the current (silent-pass) behavior
    // the warning exists to flag, not a desired outcome.
    expect(schema.safeParse({ contact_no: 'not a phone number' }).success).toBe(true)

    warnSpy.mockRestore()
  })
})

describe('messageKey resolution', () => {
  it('resolves messageKey against the central VALIDATION_MESSAGES catalog', () => {
    const schema = generateZodSchema([
      {
        name: 'email',
        label: 'Email',
        type: 'text',
        validations: { required: true, patternKey: 'email', messageKey: 'emailFormat' },
      },
    ])

    const result = schema.safeParse({ email: 'not-an-email' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(VALIDATION_MESSAGES.emailFormat)
    }
  })

  it('lets an inline customErrorMessage override messageKey', () => {
    const schema = generateZodSchema([
      {
        name: 'email',
        label: 'Email',
        type: 'text',
        validations: { required: true, patternKey: 'email', messageKey: 'emailFormat', customErrorMessage: 'Nope' },
      },
    ])

    const result = schema.safeParse({ email: 'not-an-email' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Nope')
    }
  })

  it('warns in dev when a messageKey has no matching catalog entry, and falls back to the default message', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const schema = generateZodSchema([
      {
        name: 'branch_name',
        label: 'Branch name',
        type: 'text',
        validations: { required: true, messageKey: 'not-in-catalog' },
      },
    ])

    const result = schema.safeParse({ branch_name: '' })
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('not-in-catalog'))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Branch name is required')
    }

    warnSpy.mockRestore()
  })
})

describe('isFieldRequired', () => {
  it('reads required from the validation object', () => {
    expect(
      isFieldRequired({
        name: 'email',
        label: 'Email',
        type: 'text',
        validations: { patternKey: 'email' },
      }),
    ).toBe(false)

    expect(
      isFieldRequired({
        name: 'email',
        label: 'Email',
        type: 'text',
        validations: { required: true, patternKey: 'email' },
      }),
    ).toBe(true)
  })
})

describe('isFieldVisible', () => {
  const gstinField = {
    name: 'gstin',
    label: 'GSTIN',
    type: 'text' as const,
    visibleWhen: { field: 'hasGst', equals: true },
  }

  it('is visible when there is no visibleWhen rule', () => {
    expect(isFieldVisible({ name: 'address', label: 'Address', type: 'text' }, {})).toBe(true)
  })

  it('respects an equals rule', () => {
    expect(isFieldVisible(gstinField, { hasGst: true })).toBe(true)
    expect(isFieldVisible(gstinField, { hasGst: false })).toBe(false)
    expect(isFieldVisible(gstinField, {})).toBe(false)
  })

  it('respects a notEquals rule', () => {
    const field = { name: 'other', label: 'Other', type: 'text' as const, visibleWhen: { field: 'category', notEquals: 'none' } }
    expect(isFieldVisible(field, { category: 'coffee' })).toBe(true)
    expect(isFieldVisible(field, { category: 'none' })).toBe(false)
  })

  it('respects an in rule', () => {
    const field = { name: 'other', label: 'Other', type: 'text' as const, visibleWhen: { field: 'category', in: ['coffee', 'tea'] } }
    expect(isFieldVisible(field, { category: 'coffee' })).toBe(true)
    expect(isFieldVisible(field, { category: 'soda' })).toBe(false)
  })
})

describe('rating field schema', () => {
  it('builds without throwing and enforces required min of 1', () => {
    const schema = generateZodSchema([
      {
        name: 'foodQuality',
        label: 'How would you rate your meal today?',
        type: 'rating',
        validations: { required: true },
      },
    ])

    expect(schema.safeParse({ foodQuality: 0 }).success).toBe(false)
    expect(schema.safeParse({ foodQuality: 4 }).success).toBe(true)
  })
})

describe('file field catalog-driven messages', () => {
  it('uses acceptedFormats when provided and type preset when omitted', async () => {
    const withFormats = generateZodSchema([
      {
        name: 'storeLogo',
        label: 'Upload Store Logo',
        type: 'file',
        validations: {
          required: true,
          maxFiles: 1,
          maxSize: 100,
          type: 'image',
          acceptedFormats: 'jpg, png',
          minSize: '',
        },
      },
    ])

    const empty = await withFormats.safeParseAsync({ storeLogo: [] })
    expect(empty.success).toBe(false)
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe('Please upload at least one file')
    }

    const wrongType = await withFormats.safeParseAsync({
      storeLogo: [
        {
          id: '1',
          name: 'notes.pdf',
          type: 'application/pdf',
          size: 50,
          status: 'success',
          url: 'https://cdn.example.com/notes.pdf',
        },
      ],
    })
    expect(wrongType.success).toBe(false)
    if (!wrongType.success) {
      expect(wrongType.error.issues.some((issue) => issue.message.includes('image') || issue.message.includes('not allowed'))).toBe(
        true,
      )
    }

    const typePresetOnly = resolveFileAccept({ type: 'image' })
    expect(typePresetOnly?.some((token) => token.includes('png') || token === 'image/*')).toBe(true)

    const noLimit = resolveFileAccept({ type: 'any' })
    expect(noLimit).toBeUndefined()

    expect(normalizeOptionalByteSize('')).toBeUndefined()
    expect(normalizeOptionalByteSize(2 * 1024 * 1024)).toBe(2 * 1024 * 1024)
  })

  it('resolves every supported file type preset and validates matching samples', async () => {
    const samples: Array<{ type: string; name: string; mime: string; token: string }> = [
      { type: 'image', name: 'logo.png', mime: 'image/png', token: '.png' },
      { type: 'pdf', name: 'doc.pdf', mime: 'application/pdf', token: '.pdf' },
      { type: 'excel', name: 'sheet.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', token: '.xlsx' },
      { type: 'word', name: 'letter.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', token: '.docx' },
      { type: 'powerpoint', name: 'deck.pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', token: '.pptx' },
      { type: 'document', name: 'notes.txt', mime: 'text/plain', token: '.txt' },
      { type: 'video', name: 'clip.mp4', mime: 'video/mp4', token: '.mp4' },
      { type: 'audio', name: 'track.mp3', mime: 'audio/mpeg', token: '.mp3' },
      { type: 'archive', name: 'bundle.zip', mime: 'application/zip', token: '.zip' },
      { type: 'text', name: 'readme.md', mime: 'text/markdown', token: '.md' },
      { type: 'imageFile', name: 'photo.jpg', mime: 'image/jpeg', token: '.jpg' },
      { type: 'pdfFile', name: 'file.pdf', mime: 'application/pdf', token: '.pdf' },
      { type: 'excelFile', name: 'data.xls', mime: 'application/vnd.ms-excel', token: '.xls' },
    ]

    for (const sample of samples) {
      const accept = resolveFileAccept({ type: sample.type })
      expect(accept, `preset missing for type=${sample.type}`).toBeTruthy()
      expect(accept?.some((token) => token === sample.token || token === sample.mime || token.endsWith('/*'))).toBe(true)

      const schema = generateZodSchema([
        {
          name: 'upload',
          label: 'Upload',
          type: 'file',
          validations: { type: sample.type },
        },
      ])

      const ok = await schema.safeParseAsync({
        upload: [
          {
            id: sample.name,
            name: sample.name,
            type: sample.mime,
            size: 10,
            status: 'success',
            url: `https://cdn.example.com/${sample.name}`,
          },
        ],
      })
      expect(ok.success, `${sample.type} should accept ${sample.name}`).toBe(true)
    }

    // No maxSize / empty minSize => no size rejection
    const unlimited = generateZodSchema([
      {
        name: 'upload',
        label: 'Upload',
        type: 'file',
        validations: { type: 'image', minSize: '' },
      },
    ])
    const bigOk = await unlimited.safeParseAsync({
      upload: [
        {
          id: 'huge',
          name: 'huge.png',
          type: 'image/png',
          size: 50 * 1024 * 1024,
          status: 'success',
          url: 'https://cdn.example.com/huge.png',
        },
      ],
    })
    expect(bigOk.success).toBe(true)
  })
})

describe('isFieldListable', () => {
  it('lists fields by default and honors showInList: false', async () => {
    const { isFieldListable } = await import('./dynamicFormUtils')
    expect(isFieldListable({ name: 'full_name', type: 'text', label: 'Name' })).toBe(true)
    expect(isFieldListable({ name: 'password', type: 'password', label: 'Password' })).toBe(true)
    expect(isFieldListable({ name: 'table', type: 'table', label: 'Table', tableColumns: [] })).toBe(true)
    expect(isFieldListable({ name: 'full_name', type: 'text', label: 'Name', showInList: false })).toBe(false)
    expect(isFieldListable({ name: 'save', type: 'submit', label: 'Save' })).toBe(false)
  })
})
