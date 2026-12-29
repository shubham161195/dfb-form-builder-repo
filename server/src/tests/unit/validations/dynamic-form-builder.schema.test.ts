import {
  createFormSchema,
  createInputTypeSchema,
  createJsEventSchema,
  createValidationSchema,
  listAllSubmissionsSchema,
  listAuditLogsSchema,
  listSubmissionsSchema,
  submitFormSchema,
  updateInputTypeSchema,
  updateValidationSchema,
} from '@application/validations/dynamic-form-builder.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('dynamic form builder request schemas', () => {
  // ***** Start Form Builder Testing *****
  it('accepts a form with configured fields and validations', () => {
    expectValid(createFormSchema, {
      body: {
        name: 'Contact Us',
        moduleUrl: '/admin/contact-us',
        fields: [
          {
            fieldId: 'full_name',
            type: 'text',
            label: 'Full Name',
            className: 'form-control',
            required: true,
            validations: [{ type: 'minlength', value: 3 }],
          },
        ],
      },
    });
  });
  // **** End Form Builder Testing ****

  // ***** Start Form Builder Testing *****
  it('preserves custom validation messages in form fields', () => {
    const result = createFormSchema.safeParse({
      body: {
        name: 'Contact Us',
        moduleUrl: '/admin/contact-us',
        fields: [{
          fieldId: 'full_name',
          type: 'text',
          label: 'Full Name',
          validations: [{
            type: 'maxlength',
            value: 30,
            message: 'Name is too long',
            customMessage: 'Please use 30 characters or fewer',
          }],
        }],
      },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body.fields[0].validations).toEqual([{
        type: 'maxlength',
        value: 30,
        message: 'Name is too long',
        customMessage: 'Please use 30 characters or fewer',
      }]);
    }
  });
  // **** End Form Builder Testing ****

  it('accepts and preserves generated Form ID and SEO metadata', () => {
    const result = createFormSchema.safeParse({
      body: {
        formId: 'employee-information-form',
        name: 'Employee Information',
        description: 'Employee records',
        moduleUrl: '/admin/employee-informations',
        seo: { enabled: true, title: 'Employees', description: 'Employee records', keywords: 'staff' },
        fields: [
          {
            fieldId: 'state_id',
            type: 'select',
            label: 'States',
            optionsApiUrl: '/states/active/list',
          },
          {
            fieldId: 'district_id',
            type: 'cascading-select',
            label: 'District',
            parentFieldId: 'state_id',
            optionsApiUrl: '/districts/active/list',
          },
        ],
      },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body).toMatchObject({
        formId: 'employee-information-form',
        description: 'Employee records',
        moduleUrl: '/admin/employee-informations',
        seo: { enabled: true, title: 'Employees' },
      });

    }
  });

  // ***** Start Form Builder Testing *****
  it('rejects module and option URLs that are not same-origin application paths', () => {
    expectInvalid(createFormSchema, {
      body: {
        name: 'Unsafe form',
        moduleUrl: 'https://example.invalid/admin/forms',
        fields: [],
      },
    });
    expectInvalid(createFormSchema, {
      body: {
        name: 'Unsafe form',
        moduleUrl: '/admin/unsafe',
        fields: [
          {
            fieldId: 'state_id',
            type: 'select',
            label: 'States',
            optionsApiUrl: 'ftp://example.invalid/states',
          },
        ],
      },
    });
  });
  // **** End Form Builder Testing ****

  // ***** Start Form Builder Testing *****
  it('rejects form IDs that cannot safely map to a JSON filename', () => {
    expectInvalid(createFormSchema, {
      body: {
        formId: '../outside',
        name: 'Unsafe Form',
        moduleUrl: '/admin/unsafe-form',
        fields: [],
      },
    });
  });
  // **** End Form Builder Testing ****

  // ***** Start Form Builder Testing *****
  it('requires a module URL when creating a form', () => {
    expectInvalid(createFormSchema, {
      body: { name: 'Form without route', fields: [] },
    });
  });
  // **** End Form Builder Testing ****

  it('keeps applicable input types on validation create and update', () => {
    const created = createValidationSchema.safeParse({
      body: {
        code: 'required',
        label: 'Required',
        dataType: 'string',
        message: 'This field is required',
        applicableInputTypes: ['select', 'checkbox', 'text'],
      },
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.body.applicableInputTypes).toEqual(['select', 'checkbox', 'text']);
    }

    const updated = updateValidationSchema.safeParse({
      params: { id: 'validation_1' },
      body: { applicableInputTypes: ['text'] },
    });
    expect(updated.success).toBe(true);
    if (updated.success) {
      expect(updated.data.body).toEqual({ applicableInputTypes: ['text'] });
    }
  });

  it('does not apply create defaults on partial catalog updates', () => {
    const inputType = updateInputTypeSchema.safeParse({
      params: { id: 'input_type_1' },
      body: { label: 'Text Updated' },
    });
    expect(inputType.success).toBe(true);
    if (inputType.success) {
      expect(inputType.data.body).toEqual({ label: 'Text Updated' });
    }

    const validation = updateValidationSchema.safeParse({
      params: { id: 'validation_1' },
      body: { label: 'Min length Updated' },
    });
    expect(validation.success).toBe(true);
    if (validation.success) {
      expect(validation.data.body).toEqual({ label: 'Min length Updated' });
    }
  });

  it('rejects malformed reusable definition codes', () => {
    expectInvalid(createInputTypeSchema, {
      body: { code: '../text', label: 'Text', supportedAttributes: [] },
    });
  });

  it('only accepts validation codes supported by the submission validator', () => {
    expectInvalid(createValidationSchema, {
      body: { code: 'custom_code', label: 'Custom', dataType: 'string', message: 'Invalid' },
    });
  });

  // ***** Start Form Builder Testing *****
  it('accepts additional input validations needed by generated forms', () => {
    expectValid(createValidationSchema, {
      body: { code: 'integer', label: 'Integer', dataType: 'number', message: 'Enter a whole number' },
    });
    expectValid(createValidationSchema, {
      body: { code: 'phone', label: 'Phone', dataType: 'string', message: 'Enter a 10-digit phone number' },
    });
  });
  // **** End Form Builder Testing ****

  it('rejects duplicate field ids', () => {
    expectInvalid(createFormSchema, {
      body: {
        name: 'Bad form',
        fields: [
          { fieldId: 'email', type: 'text', label: 'Email' },
          { fieldId: 'email', type: 'text', label: 'Again' },
        ],
      },
    });
  });

  it('requires submission data to be a JSON object', () => {
    expectInvalid(submitFormSchema, { params: { id: 'f1' }, body: { data: [] } });
  });

  it('coerces and bounds pagination input', () => {
    expectValid(listSubmissionsSchema, {
      params: { id: 'f1' },
      query: { page: '2', per_page: '50' },
    });
    expectInvalid(listSubmissionsSchema, {
      params: { id: 'f1' },
      query: { per_page: '1000' },
    });
  });

  it('accepts cross-form submission and audit log list queries', () => {
    expectValid(listAllSubmissionsSchema, {
      query: { page: '1', per_page: '20', formId: 'form_1' },
    });
    expectValid(listAuditLogsSchema, {
      query: { entityType: 'form', entityId: 'form_1' },
    });
    expectInvalid(listAuditLogsSchema, {
      query: { entityType: 'form' },
    });
    expectValid(listAuditLogsSchema, {
      query: { entityType: 'js_event', entityId: 'event_1' },
    });
  });

  it('accepts administrator-defined JavaScript events and scoped form CSS', () => {
    const camelCaseEvent = createJsEventSchema.safeParse({
      body: { code: 'onChange', label: 'Change', applicableInputTypes: ['text'] },
    });
    expect(camelCaseEvent.success).toBe(true);
    if (camelCaseEvent.success) {
      expect(camelCaseEvent.data.body.code).toBe('onChange');
    }
    expectInvalid(createJsEventSchema, {
      body: { code: 'click', label: 'Click' },
    });
    const parsed = createFormSchema.safeParse({
      body: {
        name: 'Styled',
        moduleUrl: '/admin/styled-forms',
        customCss: 'input { color: navy; }',
        fields: [{
          fieldId: 'email',
          type: 'text',
          label: 'Email',
          events: [{ code: 'onchange', script: 'field.setAttribute("data-dirty", "true")' }],
        }],
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.body.fields[0].events?.[0].code).toBe('onchange');
    }
    expectInvalid(createFormSchema, {
      body: {
        name: 'Styled',
        moduleUrl: '/admin/styled-forms',
        customCss: '</style><script>alert(1)</script>',
        fields: [],
      },
    });
  });
});
