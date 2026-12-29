import { randomUUID } from 'crypto';
import path from 'path';

import type { Request, Response } from 'express';

import { getStorageProvider } from '@config/storage';

import { UserRole } from '@constants/user.constants';
import { formBehaviorPresentation } from '@application/dynamic-form-builder/form-behavior';
import type {
  FormRecord,
  InputTypeRecord,
  JsEventRecord,
  ValidationRecord,
} from '@application/dynamic-form-builder/dynamic-form-builder.types';
import type {
  FormDefinitionInput,
  PaginationInput,
} from '@application/validations/dynamic-form-builder.schema';
import dynamicFormBuilderService from '@services/dynamic-form-builder.service';
import { fetchRemoteFieldOptions } from '@services/field-options-proxy.service';

const actorId = (req: Request): string | null => {
  const userId = req.user?.userId;
  if (userId === undefined || userId === null) {
    return null;
  }
  return String(userId);
};

class DynamicFormBuilderController {
  async listInputTypes(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listCatalog(
      'input-type',
      req.query as unknown as PaginationInput & { active?: string }
    );
    res.sendSuccess(result, 'Input types retrieved successfully');
  }

  async createInputType(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.createInputType(req.body, actorId(req));
    res.sendCustom(201, result, 'Input type created successfully', true);
  }

  async updateInputType(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.updateInputType(
      req.params.id,
      req.body as Partial<InputTypeRecord>,
      actorId(req)
    );
    res.sendSuccess(result, 'Input type updated successfully');
  }

  async updateInputTypeStatus(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.setCatalogStatus(
      'input-type',
      req.params.id,
      req.body.status as 'active' | 'inactive',
      actorId(req)
    );
    res.sendSuccess(result, 'Input type status updated successfully');
  }

  async deleteInputType(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.hardDeleteCatalog(
      'input-type',
      req.params.id,
      actorId(req)
    );
    res.sendSuccess(result, 'Input type deleted successfully');
  }

  async listValidations(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listCatalog(
      'validation',
      req.query as unknown as PaginationInput & { active?: string }
    );
    res.sendSuccess(result, 'Validations retrieved successfully');
  }

  async createValidation(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.createValidation(req.body, actorId(req));
    res.sendCustom(201, result, 'Validation created successfully', true);
  }

  async updateValidation(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.updateValidation(
      req.params.id,
      req.body as Partial<ValidationRecord>,
      actorId(req)
    );
    res.sendSuccess(result, 'Validation updated successfully');
  }

  async updateValidationStatus(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.setCatalogStatus(
      'validation',
      req.params.id,
      req.body.status as 'active' | 'inactive',
      actorId(req)
    );
    res.sendSuccess(result, 'Validation status updated successfully');
  }

  async deleteValidation(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.hardDeleteCatalog(
      'validation',
      req.params.id,
      actorId(req)
    );
    res.sendSuccess(result, 'Validation deleted successfully');
  }

  async listJsEvents(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listCatalog(
      'js-event',
      req.query as unknown as PaginationInput & { active?: string }
    );
    res.sendSuccess(result, 'JavaScript events retrieved successfully');
  }

  async createJsEvent(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.createJsEvent(req.body, actorId(req));
    res.sendCustom(201, result, 'JavaScript event created successfully', true);
  }

  async updateJsEvent(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.updateJsEvent(
      req.params.id,
      req.body as Partial<JsEventRecord>,
      actorId(req)
    );
    res.sendSuccess(result, 'JavaScript event updated successfully');
  }

  async updateJsEventStatus(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.setCatalogStatus(
      'js-event',
      req.params.id,
      req.body.status as 'active' | 'inactive',
      actorId(req)
    );
    res.sendSuccess(result, 'JavaScript event status updated successfully');
  }

  async deleteJsEvent(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.hardDeleteCatalog(
      'js-event',
      req.params.id,
      actorId(req)
    );
    res.sendSuccess(result, 'JavaScript event deleted successfully');
  }

  async listForms(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listForms(
      req.query as unknown as PaginationInput & { status?: FormRecord['status'] }
    );
    res.sendSuccess(result, 'Forms retrieved successfully');
  }

  async getForm(req: Request, res: Response): Promise<void> {
    const version = req.query.version === undefined ? undefined : Number(req.query.version);
    const isAdmin = req.user?.role === UserRole.ADMIN || req.user?.role === UserRole.SUPER_ADMIN;
    const result = await dynamicFormBuilderService.getForm(req.params.id, version, isAdmin);
    const {
      inputTypesSnapshot: _inputTypesSnapshot,
      validationRulesSnapshot: _validationRulesSnapshot,
      jsEventsSnapshot: _jsEventsSnapshot,
      ...form
    } = result;
    const scopeId = form.formId || form.id;
    res.sendSuccess(
      {
        ...form,
        presentation: formBehaviorPresentation(scopeId, form.customCss ?? ''),
      },
      'Form retrieved successfully'
    );
  }

  async createForm(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.createForm(
      req.body as FormDefinitionInput,
      actorId(req)
    );
    res.sendCustom(201, result, 'Draft form created successfully', true);
  }

  async updateForm(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.updateForm(
      req.params.id,
      req.body as FormDefinitionInput,
      actorId(req)
    );
    res.sendSuccess(result, 'Draft form updated successfully');
  }

  async updateFormStatus(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.setFormStatus(
      req.params.id,
      req.body.status as 'active' | 'inactive',
      actorId(req)
    );
    res.sendSuccess(result, 'Form status updated successfully');
  }

  async deleteForm(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.hardDeleteForm(req.params.id, actorId(req));
    res.sendSuccess(result, 'Form deleted successfully');
  }

  async publishForm(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.publishForm(req.params.id, actorId(req));
    res.sendSuccess(result, 'Form published successfully');
  }

  async createNextDraft(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.createNextDraft(req.params.id, actorId(req));
    res.sendSuccess(result, 'Draft created from the latest published version');
  }

  async submitForm(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.submitForm(
      req.params.id,
      req.body.data as Record<string, unknown>,
      actorId(req)
    );
    res.sendCustom(201, result, 'Form submitted successfully', true);
  }

  async listSubmissions(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listSubmissions(
      req.params.id,
      req.query as unknown as PaginationInput & { from?: string; to?: string; version?: number }
    );
    res.sendSuccess(result, 'Submissions retrieved successfully');
  }

  async listAllSubmissions(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listAllSubmissions(
      req.query as unknown as PaginationInput & {
        from?: string;
        to?: string;
        version?: number;
        formId?: string;
      }
    );
    res.sendSuccess(result, 'Submissions retrieved successfully');
  }

  async listAuditLogs(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.listAuditLogs(
      req.query as unknown as PaginationInput & { entityType?: string; entityId?: string }
    );
    res.sendSuccess(result, 'Audit logs retrieved successfully');
  }

  async uploadFormFile(req: Request, res: Response): Promise<void> {
    if (!req.file?.buffer) {
      res.sendBadRequest('Upload file is required (field name: file)');
      return;
    }

    const rawExtension = path.extname(req.file.originalname || '').toLowerCase();
    const extension = /^\.[a-z0-9]{1,8}$/.test(rawExtension) ? rawExtension : '';
    const id = randomUUID();
    const stored = await getStorageProvider().upload(`form-uploads/${id}${extension}`, req.file.buffer, {
      contentType: req.file.mimetype,
    });

    res.sendCreated(
      {
        id,
        url: stored.url,
        name: req.file.originalname,
        type: req.file.mimetype,
      },
      'File uploaded successfully'
    );
  }

  async getSubmission(req: Request, res: Response): Promise<void> {
    const result = await dynamicFormBuilderService.getSubmission(
      req.params.id,
      req.params.submissionId
    );
    res.sendSuccess(result, 'Submission retrieved successfully');
  }

  async lookupFieldOptions(req: Request, res: Response): Promise<void> {
    const {
      url,
      apiCurl,
      search,
      searchParam = 'search',
      dependsOnValue,
      dependsOnParam,
      auth,
    } = req.body as {
      url?: string;
      apiCurl?: string;
      search?: string;
      searchParam?: string;
      dependsOnValue?: unknown;
      dependsOnParam?: string;
      auth?: Parameters<typeof fetchRemoteFieldOptions>[0]['auth'];
    };

    const params: Record<string, unknown> = {};
    if (search?.trim()) params[searchParam] = search.trim();
    const pathToken = /\{(?:parent|value|dependsOn)\}/;
    const canFillPath = dependsOnValue !== undefined && dependsOnValue !== ''
      && (pathToken.test(url ?? '') || pathToken.test(apiCurl ?? ''));
    const encodedParent = canFillPath ? encodeURIComponent(String(dependsOnValue)) : '';
    const resolvedUrl = canFillPath && url
      ? url.replace(/\{(?:parent|value|dependsOn)\}/g, encodedParent)
      : url;
    const resolvedCurl = canFillPath && apiCurl
      ? apiCurl.replace(/\{(?:parent|value|dependsOn)\}/g, encodedParent)
      : apiCurl;
    if (!canFillPath && dependsOnParam && dependsOnValue !== undefined && dependsOnValue !== '') {
      params[dependsOnParam] = dependsOnValue;
    }

    const data = await fetchRemoteFieldOptions({ url: resolvedUrl, apiCurl: resolvedCurl, auth, params });
    res.sendSuccess(data, 'Options retrieved successfully');
  }
}

export default new DynamicFormBuilderController();
