import type { Request, Response } from 'express';
import moduleCreationService from '@services/module-creation.service';
import { logger } from '@config/logger';
import { ConflictException } from '@application/errors';
import '@middleware/responseHandler';

export class ModuleCreationController {
  async createModule(req: Request, res: Response): Promise<void> {
    try {
      // ***** Start Form Builder Testing *****
      req.setTimeout(0);
      res.setTimeout(0);
      // **** End Form Builder Testing ****
      const { module_name, form_id, fields, replace_active_job } = req.body;
      const result = await moduleCreationService.createModule(module_name, fields, form_id, {
        replaceActiveJob: replace_active_job === true,
      });

      // ***** Start Form Builder Testing *****
      const message = `Module '${result.module_name}' was created. The schema was rebuilt, the migration was applied, and the server is restarting.`;
      res.status(200).sendSuccess(result, message);
      // **** End Form Builder Testing ****
    } catch (error: any) {
      logger.error({ err: error }, 'Module creation execution failed');
      if (error instanceof ConflictException) {
        let details: unknown = error.details;
        if (typeof error.details === 'string') {
          try {
            details = JSON.parse(error.details);
          } catch {
            details = error.details;
          }
        }
        res.sendConflict(error.message, details as never);
        return;
      }
      res.sendBadRequest(
        error.message || 'Failed to create module via hygen'
      );
    }
  }

  async checkModuleExists(req: Request, res: Response): Promise<void> {
    try {
      const module_name = String(req.query.module_name ?? '');
      const exists = await moduleCreationService.moduleExists(module_name);
      res.sendSuccess({ module_name, exists }, 'Module existence checked');
    } catch (error) {
      logger.error({ err: error }, 'Module existence check failed');
      res.sendServerError('Failed to check module existence');
    }
  }

  async getModuleCreationJob(req: Request, res: Response): Promise<void> {
    try {
      const job = await moduleCreationService.getModuleCreationJob(req.params.jobId);
      if (!job) {
        res.sendNotFound('Module creation job was not found');
        return;
      }
      res.sendSuccess(job, 'Module creation job status retrieved');
    } catch (error) {
      logger.error({ err: error, jobId: req.params.jobId }, 'Failed to retrieve module creation job');
      res.sendServerError('Failed to retrieve module creation job');
    }
  }

  async getLatestModuleCreationJob(req: Request, res: Response): Promise<void> {
    try {
      const module_name = String(req.query.module_name ?? '');
      const form_id = String(req.query.form_id ?? '');
      const job = await moduleCreationService.getLatestModuleCreationJob(
        module_name,
        form_id || undefined
      );
      res.sendSuccess({ module_name, job }, 'Latest module creation job status retrieved');
    } catch (error) {
      logger.error({ err: error }, 'Failed to retrieve latest module creation job');
      res.sendServerError('Failed to retrieve latest module creation job');
    }
  }
}

export const moduleCreationController = new ModuleCreationController();
export default moduleCreationController;
