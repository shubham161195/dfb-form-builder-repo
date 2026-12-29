import dynamicFormBuilderController from '@controllers/dynamic-form-builder.controller';
import moduleCreationController from '@controllers/module-creation.controller';
import {
  moduleCreationExistsSchema,
  moduleCreationJobSchema,
  moduleCreationSchema,
  moduleCreationStatusSchema,
} from '@application/validations/module-creation.schema';
import {
  createFormSchema,
  createInputTypeSchema,
  createJsEventSchema,
  createValidationSchema,
  formIdSchema,
  getFormSchema,
  listAllSubmissionsSchema,
  listAuditLogsSchema,
  listFormsSchema,
  listInputTypesSchema,
  listJsEventsSchema,
  listSubmissionsSchema,
  listValidationsSchema,
  lookupFieldOptionsSchema,
  submissionIdSchema,
  submitFormSchema,
  updateCatalogStatusSchema,
  updateFormSchema,
  updateFormStatusSchema,
  updateInputTypeSchema,
  updateJsEventSchema,
  updateValidationSchema,
} from '@application/validations/dynamic-form-builder.schema';
import { MenuRoute, PermissionAction } from '@application/constants';
import { authenticate, optionalAuthenticate, requirePermission } from '@middleware/auth.middleware';
import { ALL_ALLOWED_MIME_TYPES, FILE_SIZE_LIMITS, upload } from '@middleware/upload.middleware';
import {
  isLegacyFormLookupQuery,
  optionalDecryptCustomQueryParams,
  optionalDecryptCustomRequestBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router } from 'express';

const router = Router();
const formBuilderAccess = (action: PermissionAction) => [
  authenticate,
  requirePermission(MenuRoute.FORM_BUILDER, action),
];
const decryptQuery = optionalDecryptCustomQueryParams;
const decryptBody = optionalDecryptCustomRequestBody;

/**
 * @swagger
 * /input-types:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List input types
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: active
 *         schema: { type: boolean }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: per_page
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *     responses:
 *       200: { description: Input types returned }
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Create an input type
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [code, label], properties: { code: { type: string }, label: { type: string }, description: { type: string }, icon: { type: string }, supportedAttributes: { type: array, items: { type: string } }, active: { type: boolean } } }
 *     responses:
 *       201: { description: Input type created }
 * /input-types/{id}:
 *   put:
 *     tags: [Dynamic Form Builder]
 *     summary: Update an input type
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Input type updated }
 *   delete:
 *     tags: [Dynamic Form Builder]
 *     summary: Permanently delete an input type
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Input type deleted }
 * /input-types/{id}/status:
 *   patch:
 *     tags: [Dynamic Form Builder]
 *     summary: Set input type active or inactive
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [active, inactive] } } }
 *     responses:
 *       200: { description: Input type status updated }
 * /validations:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List validation definitions
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Validations returned }
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Create a validation definition
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Validation created }
 * /validations/{id}:
 *   put:
 *     tags: [Dynamic Form Builder]
 *     summary: Update a validation definition
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Validation updated }
 *   delete:
 *     tags: [Dynamic Form Builder]
 *     summary: Permanently delete a validation definition
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Validation deleted }
 * /validations/{id}/status:
 *   patch:
 *     tags: [Dynamic Form Builder]
 *     summary: Set validation active or inactive
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [active, inactive] } } }
 *     responses:
 *       200: { description: Validation status updated }
 * /js-events:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List JavaScript event definitions
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: JavaScript events returned }
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Create a JavaScript event definition
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: JavaScript event created }
 * /js-events/{id}:
 *   put:
 *     tags: [Dynamic Form Builder]
 *     summary: Update a JavaScript event definition
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: JavaScript event updated }
 *   delete:
 *     tags: [Dynamic Form Builder]
 *     summary: Permanently delete a JavaScript event definition
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: JavaScript event deleted }
 * /js-events/{id}/status:
 *   patch:
 *     tags: [Dynamic Form Builder]
 *     summary: Set JavaScript event active or inactive
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: JavaScript event status updated }
 * /forms:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List forms
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Forms returned }
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Create a draft form
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Draft created }
 * /forms/{id}:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: Get a form or its latest published configuration
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Form configuration returned }
 *   put:
 *     tags: [Dynamic Form Builder]
 *     summary: Update a draft form
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Draft updated }
 *   delete:
 *     tags: [Dynamic Form Builder]
 *     summary: Permanently delete a form and its versions/submissions
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Form deleted }
 * /forms/{id}/status:
 *   patch:
 *     tags: [Dynamic Form Builder]
 *     summary: Set form active or inactive
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [status], properties: { status: { type: string, enum: [active, inactive] } } }
 *     responses:
 *       200: { description: Form status updated }
 * /forms/{id}/publish:
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Publish a form version
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Immutable version published }
 * /forms/{id}/drafts:
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Start a draft from the latest published version
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: New draft created }
 * /forms/{id}/submissions:
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Submit data to the latest published form version
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       201: { description: Submission stored }
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List submissions for a form
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Submissions returned }
 * /forms/{id}/submissions/{submissionId}:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: Get a form submission
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: path, name: submissionId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Submission returned }
 * /submissions:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List submissions across forms
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Submissions returned }
 * /audit-logs:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: List form-builder configuration audit events
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Audit logs returned }
 */

router.get(
  '/input-types',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listInputTypesSchema),
  dynamicFormBuilderController.listInputTypes
);
router.post(
  '/input-types',
  ...formBuilderAccess(PermissionAction.ADD),
  decryptBody,
  validateRequest(createInputTypeSchema),
  dynamicFormBuilderController.createInputType
);
router.put(
  '/input-types/:id',
  ...formBuilderAccess(PermissionAction.EDIT),
  decryptBody,
  validateRequest(updateInputTypeSchema),
  dynamicFormBuilderController.updateInputType
);
router.patch(
  '/input-types/:id/status',
  ...formBuilderAccess(PermissionAction.STATUS),
  decryptBody,
  validateRequest(updateCatalogStatusSchema),
  dynamicFormBuilderController.updateInputTypeStatus
);
router.delete(
  '/input-types/:id',
  ...formBuilderAccess(PermissionAction.DELETE),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.deleteInputType
);

router.get(
  '/validations',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listValidationsSchema),
  dynamicFormBuilderController.listValidations
);
router.post(
  '/validations',
  ...formBuilderAccess(PermissionAction.ADD),
  decryptBody,
  validateRequest(createValidationSchema),
  dynamicFormBuilderController.createValidation
);
router.put(
  '/validations/:id',
  ...formBuilderAccess(PermissionAction.EDIT),
  decryptBody,
  validateRequest(updateValidationSchema),
  dynamicFormBuilderController.updateValidation
);
router.patch(
  '/validations/:id/status',
  ...formBuilderAccess(PermissionAction.STATUS),
  decryptBody,
  validateRequest(updateCatalogStatusSchema),
  dynamicFormBuilderController.updateValidationStatus
);
router.delete(
  '/validations/:id',
  ...formBuilderAccess(PermissionAction.DELETE),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.deleteValidation
);

router.get(
  '/js-events',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listJsEventsSchema),
  dynamicFormBuilderController.listJsEvents
);
router.post(
  '/js-events',
  ...formBuilderAccess(PermissionAction.ADD),
  decryptBody,
  validateRequest(createJsEventSchema),
  dynamicFormBuilderController.createJsEvent
);
router.put(
  '/js-events/:id',
  ...formBuilderAccess(PermissionAction.EDIT),
  decryptBody,
  validateRequest(updateJsEventSchema),
  dynamicFormBuilderController.updateJsEvent
);
router.patch(
  '/js-events/:id/status',
  ...formBuilderAccess(PermissionAction.STATUS),
  decryptBody,
  validateRequest(updateCatalogStatusSchema),
  dynamicFormBuilderController.updateJsEventStatus
);
router.delete(
  '/js-events/:id',
  ...formBuilderAccess(PermissionAction.DELETE),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.deleteJsEvent
);

router.get(
  '/submissions',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listAllSubmissionsSchema),
  dynamicFormBuilderController.listAllSubmissions
);
router.get(
  '/audit-logs',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listAuditLogsSchema),
  dynamicFormBuilderController.listAuditLogs
);

router.post(
  '/forms/options/lookup',
  authenticate,
  decryptBody,
  validateRequest(lookupFieldOptionsSchema),
  dynamicFormBuilderController.lookupFieldOptions
);
router.get(
  '/forms',
  // Legacy static-form lookup uses encrypted `formaction`. Admin form-builder lists use
  // encrypted pagination — only hand off when the payload is the static-form shape.
  (req, _res, next) => (isLegacyFormLookupQuery(req) ? next('router') : next()),
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listFormsSchema),
  dynamicFormBuilderController.listForms
);
router.get(
  '/forms/:id/submissions/:submissionId',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(submissionIdSchema),
  dynamicFormBuilderController.getSubmission
);
router.get(
  '/forms/:id/submissions',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(listSubmissionsSchema),
  dynamicFormBuilderController.listSubmissions
);
router.post(
  '/forms/:id/submissions',
  optionalAuthenticate,
  decryptBody,
  validateRequest(submitFormSchema),
  dynamicFormBuilderController.submitForm
);
router.post(
  '/forms/:id/publish',
  ...formBuilderAccess(PermissionAction.EDIT),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.publishForm
);
router.post(
  '/forms/:id/drafts',
  ...formBuilderAccess(PermissionAction.EDIT),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.createNextDraft
);
/**
 * @swagger
 * /forms/module_creation:
 *   post:
 *     tags: [Dynamic Form Builder]
 *     summary: Generate a backend CRUD module via hygen
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [module_name, fields]
 *             properties:
 *               module_name:
 *                 type: string
 *                 example: employeeManagement
 *               fields:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name: { type: string, example: empName }
 *                     type: { type: string, example: string }
 *                     required: { type: boolean, example: true }
 *     responses:
 *       202: { description: Module generation queued; response includes a status URL }
 *       400: { description: Invalid parameters or generator error }
 * /forms/module_creation/{jobId}:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: Retrieve module generation status
 *     parameters: [{ in: path, name: jobId, required: true, schema: { type: string, format: uuid } }]
 *     responses:
 *       200: { description: Current generation status and result }
 *       404: { description: Job not found }
 * /forms/module_creation/status:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: Retrieve the latest module generation status by form ID or module name
 *     parameters:
 *       - in: query
 *         name: form_id
 *         schema: { type: string }
 *       - in: query
 *         name: module_name
 *         schema: { type: string }
 *     responses:
 *       200: { description: Latest matching module generation status, or null when none exists }
 * /forms/module_creation/exists:
 *   get:
 *     tags: [Dynamic Form Builder]
 *     summary: Check whether the backend module's generated source artifacts exist
 *     parameters: [{ in: query, name: module_name, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Module existence status }
 */
router.get(
  '/forms/module_creation/exists',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(moduleCreationExistsSchema),
  moduleCreationController.checkModuleExists
);
router.post(
  '/forms/module_creation',
  ...formBuilderAccess(PermissionAction.EDIT),
  decryptBody,
  validateRequest(moduleCreationSchema),
  moduleCreationController.createModule
);
router.get(
  '/forms/module_creation/status',
  ...formBuilderAccess(PermissionAction.VIEW),
  decryptQuery,
  validateRequest(moduleCreationStatusSchema),
  moduleCreationController.getLatestModuleCreationJob
);
router.get(
  '/forms/module_creation/:jobId',
  ...formBuilderAccess(PermissionAction.VIEW),
  validateRequest(moduleCreationJobSchema),
  moduleCreationController.getModuleCreationJob
);
router.post(
  '/forms/uploads',
  authenticate,
  upload.custom('file', {
    allowedTypes: ALL_ALLOWED_MIME_TYPES,
    maxFileSize: FILE_SIZE_LIMITS.documents,
  }),
  dynamicFormBuilderController.uploadFormFile
);
router.get(
  '/forms/:id',
  optionalAuthenticate,
  decryptQuery,
  validateRequest(getFormSchema),
  dynamicFormBuilderController.getForm
);
router.post(
  '/forms',
  ...formBuilderAccess(PermissionAction.ADD),
  decryptBody,
  validateRequest(createFormSchema),
  dynamicFormBuilderController.createForm
);
router.put(
  '/forms/:id',
  ...formBuilderAccess(PermissionAction.EDIT),
  decryptBody,
  validateRequest(updateFormSchema),
  dynamicFormBuilderController.updateForm
);
router.patch(
  '/forms/:id/status',
  ...formBuilderAccess(PermissionAction.STATUS),
  decryptBody,
  validateRequest(updateFormStatusSchema),
  dynamicFormBuilderController.updateFormStatus
);
router.delete(
  '/forms/:id',
  ...formBuilderAccess(PermissionAction.DELETE),
  validateRequest(formIdSchema),
  dynamicFormBuilderController.deleteForm
);

export default router;
