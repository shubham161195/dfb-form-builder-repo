import type { DynamicFormField } from '@application/validations/dynamic-form-builder.schema';

export interface InputTypeRecord {
  id: string;
  code: string;
  label: string;
  description: string;
  icon: string;
  supportedAttributes: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationRecord {
  id: string;
  code: string;
  label: string;
  dataType: string;
  configSchema: Record<string, unknown>;
  message: string;
  applicableInputTypes?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JsEventRecord {
  id: string;
  code: string;
  label: string;
  description: string;
  /** DOM event without the `on` prefix, for example `change` from `onchange`. */
  eventName: string;
  applicableInputTypes: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormRecord {
  id: string;
  formId?: string;
  name: string;
  description?: string;
  moduleUrl?: string;
  seo?: {
    enabled: boolean;
    title: string;
    description: string;
    keywords: string;
  };
  version: number;
  status: 'draft' | 'published' | 'inactive';
  fields: DynamicFormField[];
  /** Author CSS. Renderers scope it to this form before applying it. */
  customCss?: string;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  inputTypesSnapshot?: Record<string, InputTypeRecord>;
  validationRulesSnapshot?: Record<string, ValidationRecord>;
  jsEventsSnapshot?: Record<string, JsEventRecord>;
}

export interface SubmissionRecord {
  id: string;
  formId: string;
  formVersion: number;
  data: Record<string, unknown>;
  submittedBy: string | null;
  submittedAt: string;
}

export interface AuditRecord {
  id?: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValue: unknown;
  newValue: unknown;
  userId: string | null;
  createdAt: string;
}

export type CatalogRecord = InputTypeRecord | ValidationRecord | JsEventRecord;
export type CatalogKind = 'input-type' | 'validation' | 'js-event';
