import type { SkuMaster } from '@prisma/client';
import { SkuResponseDTO } from '@application/dtos/sku.dto';

describe('SkuResponseDTO recipes', () => {
  const baseRecord = {
    id: 1,
    name: 'Sample SKU',
    defaultRecipeId: null,
    description: null,
    imageId1: null,
    imageId2: null,
    imageId3: null,
    skuType: null,
    status: 'ACTIVE',
    recordApprovalStatus: 'APPROVED',
    pendingRequestId: null,
    createdAt: 1785153036,
    updatedAt: 1785153036,
  } as unknown as SkuMaster;

  it('maps recipes relation to snake_case API output', () => {
    const record = {
      ...baseRecord,
      recipes: [
        {
          id: 10,
          version: 'v1',
          recipeName: 'Recipe A',
          recipePreparation: 'Prep A',
          status: 'ACTIVE',
        },
        { id: 11, version: 'v2', recipeName: 'Recipe B', status: 'INACTIVE' },
      ],
    } as unknown as SkuMaster;

    const dto = SkuResponseDTO.fromModel(record);

    expect(dto.recipes).toEqual([
      {
        id: 10,
        version: 'v1',
        recipe_name: 'Recipe A',
        recipe_preparation: 'Prep A',
        status: 'active',
      },
      {
        id: 11,
        version: 'v2',
        recipe_name: 'Recipe B',
        recipe_preparation: null,
        status: 'inactive',
      },
    ]);
  });

  it('maps image relations and ids', () => {
    const record = {
      ...baseRecord,
      imageId1: 7,
      imageId2: 8,
      imageId3: null,
      image1: { id: 7, image: 'a.png' },
      image2: { id: 8, image: 'b.png' },
      image3: null,
    } as unknown as SkuMaster;

    const dto = SkuResponseDTO.fromModel(record);

    expect(dto.image_id1).toBe(7);
    expect(dto.image_id2).toBe(8);
    expect(dto.image_id3).toBeNull();
    expect(dto.image1).toEqual({ id: 7, image: 'a.png' });
    expect(dto.image2).toEqual({ id: 8, image: 'b.png' });
    expect(dto.image3).toBeNull();
  });

  it('returns empty recipes array when relation is absent', () => {
    const dto = SkuResponseDTO.fromModel(baseRecord);

    expect(dto.recipes).toEqual([]);
  });
});
