
jest.mock('@repositories/sku.repository');
jest.mock('@repositories/recipe.repository');
jest.mock('@repositories/image-library.repository');
jest.mock('@application/helpers/approval.helper', () => ({
  approveEntityApprovalRequest: jest.fn(),
  rejectEntityApprovalRequest: jest.fn(),
  loadEntityListApprovalData: jest.fn().mockResolvedValue({
    pendingByEntityId: new Map(),
    pendingCreates: [],
  }),
  submitEntityCreateApproval: jest.fn(),
  submitEntityUpdateApproval: jest.fn(),
  submitEntityDeleteApproval: jest.fn(),
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import skuMasterService from '@services/sku-master.service';
import skuRepository from '@repositories/sku.repository';
import recipeRepository from '@repositories/recipe.repository';
import imageLibraryRepository from '@repositories/image-library.repository';
import {
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
} from '@application/helpers/approval.helper';

const mockedRepo = skuRepository as jest.Mocked<typeof skuRepository>;
const mockedRecipeRepo = recipeRepository as jest.Mocked<typeof recipeRepository>;
const mockedImageRepo = imageLibraryRepository as jest.Mocked<typeof imageLibraryRepository>;
const mockedSubmitCreate = submitEntityCreateApproval as jest.MockedFunction<
  typeof submitEntityCreateApproval
>;
const mockedSubmitUpdate = submitEntityUpdateApproval as jest.MockedFunction<
  typeof submitEntityUpdateApproval
>;
const actor = { userId: 1, email: 'maker@example.com', role: 'maker' };

describe('SkuMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedImageRepo.findById.mockResolvedValue({ id: 1 } as any);
  });

  describe('create', () => {
    it('includes recipe fields in approval proposed data', async () => {
      mockedSubmitCreate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 10,
        requestNo: 'SKU-10',
      });

      await skuMasterService.create(
        {
          name: 'Sample',
          version: 'v1',
          recipe_name: 'Base recipe',
          recipe_preparation: 'Mix ingredients',
          image_id1: 1,
        },
        actor
      );

      expect(mockedImageRepo.findById).toHaveBeenCalledWith(1);
      expect(mockedSubmitCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({
            version: 'v1',
            recipe_name: 'Base recipe',
            recipe_preparation: 'Mix ingredients',
            imageId1: 1,
          }),
        }),
        expect.any(Function)
      );
    });

    it('rejects missing image library ids before approval', async () => {
      mockedImageRepo.findById.mockResolvedValue(null);

      await expect(
        skuMasterService.create(
          {
            name: 'Sample',
            version: 'v1',
            recipe_name: 'Base recipe',
            recipe_preparation: 'Mix ingredients',
            image_id2: 99,
          },
          actor
        )
      ).rejects.toThrow('ImageLibrary with id 99 not found for image_id2');

      expect(mockedSubmitCreate).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await skuMasterService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, name: 'Sample', default_recipe_id: null, description: null, image_id1: 1, image_id2: 2, image_id3: 3, sku_type: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await skuMasterService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });

  describe('update', () => {
    const existing = {
      id: 7,
      name: 'Sample',
      defaultRecipeId: null,
      description: null,
      imageId1: null,
      imageId2: null,
      imageId3: null,
      skuType: null,
      status: 'ACTIVE',
      updatedAt: 1785153036,
    };

    beforeEach(() => {
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(existing as never);
    });

    it('rejects a recipe that is not owned by the SKU before approval submission', async () => {
      mockedRecipeRepo.findByIdIncludingInactive.mockResolvedValue({
        id: 42,
        skuId: 99,
        deletedAt: null,
      } as never);

      await expect(
        skuMasterService.update(7, { recipe_id: 42 }, actor)
      ).rejects.toMatchObject({
        message: 'Recipe not found for this SKU',
        statusCode: 400,
      });

      expect(mockedRecipeRepo.findByIdIncludingInactive).toHaveBeenCalledWith(42);
      expect(mockedSubmitUpdate).not.toHaveBeenCalled();
    });

    it('includes optional recipe fields in approval proposed data', async () => {
      mockedRecipeRepo.findByIdIncludingInactive.mockResolvedValue({
        id: 42,
        skuId: 7,
        deletedAt: null,
      } as never);
      mockedSubmitUpdate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 11,
        requestNo: 'SKU-11',
        entityId: 7,
      });

      await skuMasterService.update(
        7,
        {
          recipe_id: 42,
          version: 'v2',
          recipe_name: 'Updated recipe',
          recipe_preparation: 'Bake for 20 minutes',
          recipe_status: 'inactive',
          image_id2: 5,
        },
        actor
      );

      expect(mockedSubmitUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({
            recipe_id: 42,
            version: 'v2',
            recipe_name: 'Updated recipe',
            recipe_preparation: 'Bake for 20 minutes',
            recipe_status: 'inactive',
            imageId2: 5,
          }),
        }),
        expect.any(Function)
      );
    });

    it('omits recipe fields from a SKU-only approval payload', async () => {
      mockedSubmitUpdate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 12,
        requestNo: 'SKU-12',
        entityId: 7,
      });

      await skuMasterService.update(7, { description: 'SKU only' }, actor);

      const proposedData = mockedSubmitUpdate.mock.calls[0][0].proposedData;
      expect(proposedData).not.toHaveProperty('recipe_id');
      expect(proposedData).not.toHaveProperty('version');
      expect(proposedData).not.toHaveProperty('recipe_name');
      expect(proposedData).not.toHaveProperty('recipe_preparation');
      expect(proposedData).not.toHaveProperty('recipe_status');
    });
  });

  describe('importFromFile', () => {
    it('passes required recipe fields when importing a new SKU', async () => {
      mockedRepo.findByNameForImport.mockResolvedValue(null);
      mockedSubmitCreate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 13,
        requestNo: 'SKU-13',
      });
      const csv = [
        'name,default_recipe_id,description,image_id1,image_id2,image_id3,sku_type,status,version,recipe_name,recipe_preparation',
        'Sample,,Description,1,2,3,"{""t"":1}",active,v1,Base Recipe,Mix ingredients',
      ].join('\n');

      const result = await skuMasterService.importFromFile(Buffer.from(csv), 'skus.csv', actor);

      expect(result).toMatchObject({ total: 1, pending: 1, failed: 0 });
      expect(mockedSubmitCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({
            version: 'v1',
            recipe_name: 'Base Recipe',
            recipe_preparation: 'Mix ingredients',
            imageId1: 1,
            imageId2: 2,
            imageId3: 3,
          }),
        }),
        expect.any(Function)
      );
    });
  });

  describe('isNameExists', () => {
    it('should return true when name exists', async () => {
      mockedRepo.nameExists.mockResolvedValue(true);
      await expect(skuMasterService.isNameExists('Sample')).resolves.toBe(true);
    });
  });

});
