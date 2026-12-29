---
to: src/application/controllers/<%= h.changeCase.kebab(name) %>.controller.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const plural = h.inflection.pluralize(entity);
const pluralLabel = plural.charAt(0).toUpperCase() + plural.slice(1);
const serviceVar = h.changeCase.camel(name) + 'Service';
const approvalEntityType = h.changeCase.constantCase(entity);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const defaultSort = apiFields.length > 0 ? apiFields[0].split(':')[0].trim() : 'id';
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
const codeField = apiFields.find(f => f.includes('code'));
const uniqueFieldName = hasCodeField && codeField
  ? codeField.split(':')[0].trim()
  : hasNameField ? 'name' : null;
const uniqueCheckMethod = hasCodeField ? 'isCodeExists' : hasNameField ? 'isNameExists' : null;
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const imageFields = apiFields
  .map(f => f.split(':')[0].trim())
  .filter((fn) => fn.toLowerCase().startsWith('image'));
const hasImageFields = imageFields.length > 0;
const imageFieldsLiteral = imageFields.map((fn) => `'${fn}'`).join(', ');
%>
import { logger } from '@config/logger';
import { <%= pascalEntity %>ResponseDTO<% if (hasParentId) { %>, <%= pascalEntity %>SummaryDTO, <%= pascalEntity %>TreeDTO<% } else { %>, <%= pascalEntity %>SummaryDTO<% } %> } from '@dtos/<%= h.changeCase.kebab(entity) %>.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import <%= serviceVar %> from '@services/<%= h.changeCase.kebab(name) %>.service';
<% if (hasImageFields) { %>
import fileUploadService from '@services/file-upload.service';
<% } %>
import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalApprove,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';
<% if (hasImageFields) { %>

const <%= h.changeCase.camel(entity) %>ImageFields = [<%- imageFieldsLiteral %>] as const;

async function apply<%= pascalEntity %>ImageUploads(
  req: AuthenticatedRequest
): Promise<void> {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  if (!files) {
    return;
  }

  for (const fieldName of <%= h.changeCase.camel(entity) %>ImageFields) {
    const file = files[fieldName]?.[0];
    if (!file) {
      continue;
    }

    const uploaded = await fileUploadService.upload(
      {
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        prefix: '<%= h.changeCase.kebab(entity) %>',
      },
      req.user?.userId
    );

    // Persist storage path/URL on the matching image* column
    req.body[fieldName] = uploaded.url || uploaded.storageKey;
  }
}
<% } %>

/**
 * <%= pascalEntity %> Controller
 * Handles HTTP requests for <%= entity %> operations
 */
class <%= pascal %>Controller {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
<% if (hasImageFields) { %>
      await apply<%= pascalEntity %>ImageUploads(req);

<% } %>
      const { <%= apiFields.map(f => f.split(':')[0].trim()).join(', ') %>, status } = req.body;

<% if (uniqueFieldName && uniqueCheckMethod) { %>
      const exists = await <%= serviceVar %>.<%= uniqueCheckMethod %>(<%= uniqueFieldName %>);
      if (exists) {
        res.sendConflict(`<%= pascalEntity %> with <%= uniqueFieldName.replace(/_/g, ' ') %> '${<%= uniqueFieldName %>}' already exists`);
        return;
      }

<% } %>
      const result = await <%= serviceVar %>.create(
        {
          <%= apiFields.map(f => {
            const fn = f.split(':')[0].trim();
            return fn.includes('code') ? `${fn}: ${fn}.toUpperCase()` : fn;
          }).join(',\n          ') %>,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.<%= approvalEntityType %>,
        pendingMessage: '<%= pascalEntity %> creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(<%= pascalEntity %>ResponseDTO.fromModel(record), '<%= pascalEntity %> created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create <%= entity %> controller:');
<% if (hasParentId) { %>
      const message = getErrorMessage(error);
      if (
        message.includes('Parent <%= entity %>') ||
        message.includes('circular reference') ||
        message.includes('own parent')
      ) {
        res.sendBadRequest(message);
        return;
      }
<% } %>
      handleApprovalAwareError(error, res, 'Failed to create <%= entity %>');
    }
  }

  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,
<% if (hasParentId) { %>
        parent_id,
<% } %>
        sort_by: sortBy = '<%= defaultSort %>',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await <%= serviceVar %>.findAll({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string,
        status: status as 'active' | 'inactive',
<% if (hasParentId) { %>
        parentId: parent_id !== undefined ? Number(parent_id) : undefined,
<% } %>
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
        includeApproval: include_approval !== 'false',
        skipCache: refresh === 'true' || refresh === '1',
      });

      res.sendSuccess(
        {
          data: <%= pascalEntity %>ResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        '<%= pluralLabel %> retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll <%= plural %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve <%= plural %>');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await <%= serviceVar %>.findById(Number(id));

      if (!record) {
        res.sendNotFound(`<%= pascalEntity %> with id ${id} not found`);
        return;
      }

      res.sendSuccess(<%= pascalEntity %>ResponseDTO.fromModel(record), '<%= pascalEntity %> retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById <%= entity %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve <%= entity %>');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
<% if (hasImageFields) { %>
      await apply<%= pascalEntity %>ImageUploads(req);

<% } %>
      const { id } = req.params;
      const { <%= apiFields.map(f => f.split(':')[0].trim()).join(', ') %>, status } = req.body;

<% if (uniqueFieldName && uniqueCheckMethod) { %>
      if (<%= uniqueFieldName %>) {
        const exists = await <%= serviceVar %>.<%= uniqueCheckMethod %>(<%= uniqueFieldName %>, Number(id));
        if (exists) {
          res.sendConflict(`<%= pascalEntity %> with <%= uniqueFieldName.replace(/_/g, ' ') %> '${<%= uniqueFieldName %>}' already exists`);
          return;
        }
      }

<% } %>
      const result = await <%= serviceVar %>.update(
        Number(id),
        {
          <%= apiFields.map(f => {
            const fn = f.split(':')[0].trim();
            return fn.includes('code') ? `${fn}: ${fn}?.toUpperCase()` : fn;
          }).join(',\n          ') %>,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`<%= pascalEntity %> with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.<%= approvalEntityType %>,
        entityId: Number(id),
        pendingMessage: '<%= pascalEntity %> update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(<%= pascalEntity %>ResponseDTO.fromModel(record), '<%= pascalEntity %> updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update <%= entity %> controller:');
<% if (hasParentId) { %>
      const message = getErrorMessage(error);
      if (
        message.includes('Parent <%= entity %>') ||
        message.includes('circular reference') ||
        message.includes('own parent')
      ) {
        res.sendBadRequest(message);
        return;
      }
<% } %>
      handleApprovalAwareError(error, res, 'Failed to update <%= entity %>');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await <%= serviceVar %>.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`<%= pascalEntity %> with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.<%= approvalEntityType %>,
        entityId: Number(id),
        pendingMessage: '<%= pascalEntity %> deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, '<%= pascalEntity %> deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete <%= entity %> controller:');
      const message = getErrorMessage(error);
<% if (hasParentId) { %>
      if (message.includes('children')) {
        res.sendBadRequest(message);
        return;
      }
<% } %>
      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete <%= entity %>');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
<% if (hasParentId) { %>
        parent_id,
<% } %>
        sort_by: sortBy = '<%= defaultSort %>',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await <%= serviceVar %>.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
<% if (hasParentId) { %>
        parentId: parent_id !== undefined ? Number(parent_id) : undefined,
<% } %>
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: <%= pascalEntity %>SummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active <%= plural %> retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive <%= plural %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active <%= plural %>');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,
<% if (hasParentId) { %>
        parent_id,
<% } %>
        sort_by: sortBy = '<%= defaultSort %>',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await <%= serviceVar %>.exportToExcel({
        search: search as string | undefined,
        status: status as 'active' | 'inactive' | undefined,
<% if (hasParentId) { %>
        parentId: parent_id !== undefined ? Number(parent_id) : undefined,
<% } %>
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in exportExcel <%= entity %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export <%= plural %>');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await <%= serviceVar %>.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate <%= entity %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const file = req.file;
      if (!file?.buffer) {
        res.sendBadRequest('Import file is required (field name: file)');
        return;
      }

      const result = await <%= serviceVar %>.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, '<%= pascalEntity %> import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile <%= entity %> controller:');
      const message = getErrorMessage(error) || 'Failed to import <%= plural %>';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }
<% if (hasParentId) { %>

  async find<%= pascalEntity %>Tree(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only !== 'false';
      const tree = await <%= serviceVar %>.find<%= pascalEntity %>Tree(activeOnly);
      res.sendSuccess(<%= pascalEntity %>TreeDTO.fromTreeNodes(tree), '<%= pascalEntity %> tree retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in find<%= pascalEntity %>Tree controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve <%= entity %> tree');
    }
  }

  async findRoot<%= h.changeCase.pascal(plural) %>(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const records = await <%= serviceVar %>.findRoot<%= h.changeCase.pascal(plural) %>(true);
      res.sendSuccess(
        <%= pascalEntity %>SummaryDTO.fromModels(records),
        'Root <%= plural %> retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findRoot<%= h.changeCase.pascal(plural) %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve root <%= plural %>');
    }
  }

  async findChildren(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const activeOnly = req.query.active_only === 'true';
      const children = await <%= serviceVar %>.findChildren(Number(id), activeOnly);
      res.sendSuccess(<%= pascalEntity %>ResponseDTO.fromModels(children), '<%= pascalEntity %> children retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findChildren <%= entity %> controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve <%= entity %> children');
    }
  }

  async findAllDescendants(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const activeOnly = req.query.active_only === 'true';
      const descendants = await <%= serviceVar %>.findAllDescendants(Number(id), activeOnly);
      res.sendSuccess(<%= pascalEntity %>ResponseDTO.fromModels(descendants), '<%= pascalEntity %> descendants retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllDescendants <%= entity %> controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve <%= entity %> descendants');
    }
  }
<% } %>

  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, <%= serviceVar %>.approveApprovalRequest.bind(<%= serviceVar %>), {
      findEntity: (entityId) => <%= serviceVar %>.findById(entityId),
      toEntityDto: (record) => <%= pascalEntity %>ResponseDTO.fromModel(record),
      successApproveMessage: '<%= pascalEntity %> approval request approved successfully',
      successRejectMessage: '<%= pascalEntity %> approval request rejected successfully',
      failureApproveMessage: 'Failed to approve <%= entity %> approval request',
      failureRejectMessage: 'Failed to reject <%= entity %> approval request',
      errorApproveLog: 'Error approving <%= entity %> approval request',
      errorRejectLog: 'Error rejecting <%= entity %> approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, <%= serviceVar %>.rejectApprovalRequest.bind(<%= serviceVar %>), {
      successRejectMessage: '<%= pascalEntity %> approval request rejected successfully',
      failureRejectMessage: 'Failed to reject <%= entity %> approval request',
      errorRejectLog: 'Error rejecting <%= entity %> approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await <%= serviceVar %>.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`<%= pascalEntity %> with id ${id} not found`);
        return;
      }

      res.sendSuccess(<%= pascalEntity %>ResponseDTO.fromModel(record), '<%= pascalEntity %> status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus <%= entity %> controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update <%= entity %> status');
    }
  }
}

export default new <%= pascal %>Controller();
