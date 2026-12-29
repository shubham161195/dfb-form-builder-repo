import { describe, expect, it } from 'vitest'
import { normalizeDynamicFormSchema } from '@/services/formService'

describe('normalizeDynamicFormSchema', () => {
  it('adapts stored form-builder field ids, options, and validation rules to the dynamic form schema', () => {
    const schema = normalizeDynamicFormSchema('fallback-form', {
      formId: 'user-management-form',
      name: 'User Management',
      fields: [
        {
          fieldId: 'user_name',
          type: 'text',
          label: 'User name',
          required: true,
          validations: [{ type: 'required', value: true, message: 'Enter a user name' }],
        },
        {
          fieldId: 'notification_channels',
          type: 'checkbox',
          label: 'Notification channels',
          options: [
            { label: 'Email', value: 'email' },
            { label: 'SMS', value: 'sms' },
          ],
          required: false,
          validations: [],
        },
      ],
    })

    expect(schema.formId).toBe('user-management-form')
    expect(schema.title).toBe('User Management')
    expect(schema.fields[0]).toMatchObject({
      name: 'user_name',
      label: 'User name',
      type: 'text',
      // ***** Start Form Builder Testing *****
      validations: { required: true, ruleMessages: { required: 'Enter a user name' } },
      // **** End Form Builder Testing ****
    })
    expect(schema.fields[1]).toMatchObject({
      name: 'notification_channels',
      type: 'checkbox',
      options: [
        { label: 'Email', value: 'email' },
        { label: 'SMS', value: 'sms' },
      ],
      validations: {},
    })
  })

  // ***** Start Form Builder Testing *****
  it('keeps validation messages associated with their individual rules', () => {
    const schema = normalizeDynamicFormSchema('validation-messages-form', {
      fields: [
        {
          fieldId: 'email',
          type: 'email',
          label: 'Email',
          required: true,
          validations: [
            { type: 'required', value: true, message: 'Email is required' },
            { type: 'maxlength', value: 80, message: 'Email is too long' },
            { type: 'email', value: true, message: 'Enter a valid email address' },
          ],
        },
      ],
    })

    expect(schema.fields[0].validations).toMatchObject({
      required: true,
      maxLength: 80,
      patternKey: 'email',
      ruleMessages: {
        required: 'Email is required',
        maxLength: 'Email is too long',
        email: 'Enter a valid email address',
      },
    })
  })
  // **** End Form Builder Testing ****

  it('preserves already-normalized fields and maps registered validation codes to pattern keys', () => {
    const schema = normalizeDynamicFormSchema('legacy-form', {
      fields: [
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          validations: { required: true, maxLength: 80 },
        },
        {
          fieldId: 'contact',
          label: 'Contact',
          type: 'text',
          validations: [{ type: 'email', value: true }],
        },
      ],
    })

    expect(schema.formId).toBe('legacy-form')
    expect(schema.fields[0].validations).toMatchObject({ required: true, maxLength: 80 })
    expect(schema.fields[1].validations).toMatchObject({ patternKey: 'email' })
  })

  it('normalizes arbitrary saved field ids to backend-compatible snake_case names', () => {
    const schema = normalizeDynamicFormSchema('staff-management-form', {
      fields: [
        { fieldId: 'contact-name', type: 'text' },
        { fieldId: 'postal_code', type: 'text' },
        { fieldId: 'marketingOptIn', type: 'switch' },
        { fieldId: '2nd-line', type: 'text' },
      ],
    })

    expect(schema.fields.map((field) => field.name)).toEqual([
      'contact_name',
      'postal_code',
      'marketing_opt_in',
      '_2nd_line',
    ])
    expect(schema.fields[0].label).toBe('contact-name')
  })

  it('accepts the full set of catalog HTML input types used by generated forms', () => {
    const inputTypes = [
      'text',
      'select',
      'cascading-select',
      'radio',
      'checkbox',
      'file',
      'button',
      'color',
      'date',
      'datetime-local',
      'email',
      'image',
      'hidden',
      'month',
      'number',
      'password',
      'range',
      'reset',
      'search',
      'submit',
      'tel',
      'time',
      'url',
      'week',
    ]

    const schema = normalizeDynamicFormSchema('all-inputs-form', {
      fields: inputTypes.map((type, index) => ({
        fieldId: `field_${index}`,
        type,
        label: type,
        ...(type === 'cascading-select' ? { parentFieldId: 'field_1', optionsApiUrl: '/fields/active/list' } : {}),
      })),
    })

    expect(schema.fields.map((field) => field.type)).toEqual(inputTypes.map((type) => (
      type === 'cascading-select' ? 'cascading_select' : type
    )))
    expect(schema.fields[2]).toMatchObject({
      parentFieldId: 'field_1',
      optionsSource: {
        url: '/fields/active/list',
        dependsOn: 'field_1',
        dependsOnParam: 'field_1',
      },
    })

    // ***** Start Form Builder Testing *****
    const locationSchema = normalizeDynamicFormSchema('location-form', {
      fields: [
        { fieldId: 'state_id', type: 'select', label: 'States', optionsApiUrl: '/states/active/list' },
        { fieldId: 'district_id', type: 'cascading-select', label: 'District', parentFieldId: 'state_id', optionsApiUrl: '/districts/active/list' },
        { fieldId: 'city_id', type: 'cascading-select', label: 'City', parentFieldId: 'district_id', optionsApiUrl: '/cities/active/list' },
      ],
    })
    expect(locationSchema.fields[0].optionsSource).toMatchObject({
      url: '/states/active/list',
      labelKey: 'state_name',
      valueKey: 'id',
    })
    expect(locationSchema.fields[1].optionsSource).toMatchObject({
      url: '/districts/active/list',
      dependsOn: 'state_id',
      dependsOnParam: 'state_id',
      labelKey: 'district_name',
      valueKey: 'id',
    })
    expect(locationSchema.fields[2].optionsSource).toMatchObject({
      url: '/cities/active/list',
      dependsOn: 'district_id',
      dependsOnParam: 'district_id',
      labelKey: 'name',
      valueKey: 'id',
    })
    // **** End Form Builder Testing ****
  })

  it('normalizes multiselect and multi upload fields without changing a text field', () => {
    const schema = normalizeDynamicFormSchema('coverage-form', {
      fields: [
        { fieldId: 'name', type: 'text', label: 'Name' },
        { fieldId: 'tags', type: 'multiselect', label: 'Tags', options: ['A'] },
        { fieldId: 'photos', type: 'multi-images', label: 'Photos' },
        { fieldId: 'docs', type: 'multi-files', label: 'Docs' },
      ],
    })

    expect(schema.fields.map((field) => field.type)).toEqual(['text', 'multi-select', 'multi-image', 'multi-file'])
    expect(schema.fields[0]).not.toHaveProperty('uploadUrl')
    expect(schema.fields[2]).toMatchObject({
      uploadUrl: '/image-libraries',
      fetchUrl: '/image-libraries',
    })
    expect(schema.fields[3].uploadUrl).toBe('/forms/uploads')
  })

  it('rejects malformed fields and unsupported validation rules instead of silently dropping them', () => {
    expect(() =>
      normalizeDynamicFormSchema('invalid-form', {
        fields: [{ type: 'text', validations: [] }],
      }),
    ).toThrow('missing a field name')

    expect(() =>
      normalizeDynamicFormSchema('invalid-form', {
        fields: [{ fieldId: 'value', type: 'text', validations: [{ type: 'unknownRule', value: true }] }],
      }),
    ).toThrow('unsupported validation rule "unknownRule"')

    expect(() =>
      normalizeDynamicFormSchema('invalid-form', {
        fields: [{ fieldId: '---', type: 'text', validations: [] }],
      }),
    ).toThrow('cannot be converted to a valid field name')
  })
})
