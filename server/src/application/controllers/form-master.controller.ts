
import { logger } from '@config/logger';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import formMasterService from '@services/form-master.service';
import { Response } from 'express';

/**
 * Form Master Controller
 * Handles HTTP requests for fetching stored JSON forms.
 */
class FormMasterController {
  /**
   * Fetch a stored JSON form definition by name.
   * GET /api/v1/forms?request_data=<encrypted { formaction }>
   * Responds 200 with the form JSON, or 404 when the form does not exist.
   */
  async getForm(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { formaction } = req.query;

      const form = await formMasterService.getFormJson(formaction as string);

      if (!form) {
        res.sendNotFound(`Form '${formaction}' not found`);
        return;
      }

      res.sendSuccess(form, 'Form fetched successfully');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in getForm controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to fetch form');
    }
  }
}

export default new FormMasterController();
