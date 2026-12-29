import swaggerJsdoc from 'swagger-jsdoc';

import { config } from './config';

/**
 * Swagger configuration options
 */
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Node Architecture API',
      version: '1.0.0',
      description: 'Node.js MVC Architecture with TypeScript following MVC pattern',
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC',
      },
      contact: {
        name: 'API Support',
        url: 'https://github.com/Vinoddhakad18/node-architecture',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.port}${config.apiPrefix}`,
        description: 'Development server',
      },
      {
        url: `http://10.3.33.31:3000${config.apiPrefix}`,
        description: 'staging server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer <token>',
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API key for authentication',
        },
      },
      schemas: {
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
              example: 'Operation successful',
            },
            data: {
              type: 'object',
              description: 'Response data payload',
            },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            total_records: {
              type: 'integer',
              example: 100,
              description: 'Total number of records',
            },
            page: {
              type: 'integer',
              example: 1,
              description: 'Current page number',
            },
            per_page: {
              type: 'integer',
              example: 10,
              description: 'Records per page',
            },
            total_pages: {
              type: 'integer',
              example: 10,
              description: 'Total number of pages',
            },
          },
        },
        FileMetadata: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              example: 1,
            },
            original_name: {
              type: 'string',
              example: 'document.pdf',
            },
            storage_key: {
              type: 'string',
              example: 'uploads/2024/01/document-abc123.pdf',
            },
            mime_type: {
              type: 'string',
              example: 'application/pdf',
            },
            size: {
              type: 'integer',
              example: 1024000,
            },
            url: {
              type: 'string',
              example: 'https://storage.example.com/uploads/document.pdf',
            },
            category: {
              type: 'string',
              example: 'documents',
            },
            status: {
              type: 'string',
              enum: ['active', 'inactive', 'deleted'],
              example: 'active',
            },
            created_at: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        TokenPair: {
          type: 'object',
          properties: {
            access_token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            },
            refresh_token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            },
            expires_at: {
              type: 'integer',
              example: 1704067200,
              description: 'Unix timestamp when access token expires',
            },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            field: {
              type: 'string',
              example: 'email',
            },
            message: {
              type: 'string',
              example: 'Invalid email format',
            },
          },
        },
        Menu: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              example: 1,
            },
            name: {
              type: 'string',
              example: 'Dashboard',
            },
            route: {
              type: 'string',
              example: '/dashboard',
            },
            icon: {
              type: 'string',
              nullable: true,
              example: 'fa fa-dashboard',
            },
            parent_id: {
              type: 'integer',
              nullable: true,
              example: null,
            },
            sort_order: {
              type: 'integer',
              example: 0,
            },
            is_active: {
              type: 'boolean',
              example: true,
            },
            created_at: {
              type: 'string',
              format: 'date-time',
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        MenuTree: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              example: 1,
            },
            name: {
              type: 'string',
              example: 'Dashboard',
            },
            route: {
              type: 'string',
              example: '/dashboard',
            },
            icon: {
              type: 'string',
              nullable: true,
              example: 'fa fa-dashboard',
            },
            parent_id: {
              type: 'integer',
              nullable: true,
              example: null,
            },
            sort_order: {
              type: 'integer',
              example: 0,
            },
            is_active: {
              type: 'boolean',
              example: true,
            },
            children: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/MenuTree',
              },
            },
          },
        },
        Branch: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              example: 1,
            },
            branch_name: {
              type: 'string',
              example: 'Global Headquarters',
            },
            branch_code: {
              type: 'string',
              example: 'HQ',
            },
            address: {
              type: 'string',
              nullable: true,
              example: 'Level 1 - Root headquarters',
            },
            parent_id: {
              type: 'integer',
              nullable: true,
              example: null,
            },
            status: {
              type: 'string',
              enum: ['active', 'inactive'],
              example: 'active',
            },
            created_at: {
              type: 'string',
              format: 'date-time',
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        BranchTree: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              example: 1,
            },
            branch_name: {
              type: 'string',
              example: 'Global Headquarters',
            },
            branch_code: {
              type: 'string',
              example: 'HQ',
            },
            address: {
              type: 'string',
              nullable: true,
              example: 'Level 1 - Root headquarters',
            },
            parent_id: {
              type: 'integer',
              nullable: true,
              example: null,
            },
            status: {
              type: 'string',
              enum: ['active', 'inactive'],
              example: 'active',
            },
            created_at: {
              type: 'string',
              format: 'date-time',
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
            },
            children: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/BranchTree',
              },
            },
          },
        },
        EncryptedRequestBody: {
          type: 'object',
          required: ['request_data'],
          properties: {
            request_data: {
              type: 'string',
              description:
                'Encrypted JSON payload produced by POST /custom-crypto/encrypt',
              example:
                'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            },
          },
        },
        EncryptedJsonResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
              example: 'Request successful',
            },
            response_data: {
              type: 'string',
              description:
                'Encrypted JSON payload. Decrypt with POST /custom-crypto/decrypt.',
            },
          },
        },
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication token is missing or invalid',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Unauthorized access',
                  },
                },
              },
            },
          },
        },
        BadRequestError: {
          description: 'Bad request - validation error',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Invalid input data',
                  },
                  errors: {
                    type: 'array',
                    items: {
                      type: 'object',
                    },
                  },
                },
              },
            },
          },
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Resource not found',
                  },
                },
              },
            },
          },
        },
        InternalServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Internal server error',
                  },
                },
              },
            },
          },
        },
        ConflictError: {
          description: 'Resource conflict',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Resource already exists',
                  },
                },
              },
            },
          },
        },
        ValidationError: {
          description: 'Validation failed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false,
                  },
                  message: {
                    type: 'string',
                    example: 'Validation failed',
                  },
                  errors: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/ValidationError',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    tags: [
      {
        name: 'Health',
        description: 'Health check endpoints',
      },
      {
        name: 'Authentication',
        description:
          'Authentication endpoints. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Custom Crypto',
        description:
          'Encrypt and decrypt custom request_data / response_data tokens used by encrypted API endpoints.',
      },
      {
        name: 'Roles',
        description:
          'Role management endpoints. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Branches',
        description:
          'Branch master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'States',
        description:
          'State master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Districts',
        description:
          'District master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Cities',
        description:
          'City master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Files',
        description:
          'File upload and management. JSON endpoints use custom encryption via request_data / response_data. Multipart uploads and binary downloads are not encrypted. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Monitoring',
        description: 'Application monitoring and metrics',
      },
      {
        name: 'Menus',
        description:
          'Menu management endpoints. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Users',
        description:
          'User management with maker-checker approval on create, update, and delete. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Permissions',
        description:
          'Permission management endpoints. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Approvals',
        description:
          'Approval workflow — list, approve, reject, and cancel requests. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Activity Logs',
        description:
          'Activity log listing by UTC day. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
      {
        name: 'Forms',
        description:
          'Form master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },

      {
        name: 'Default_recipe_masters',
        description:
          'Default_recipe_master master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Skus',
        description:
          'Sku master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Menu-cards',
        description:
          'Menu-card master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Recipes',
        description:
          'Recipe master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Ro_types',
        description:
          'Ro_types master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Ro_ownership-types',
        description:
          'Ro_ownership-type master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Customers',
        description:
          'Customer master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Image-libraries',
        description:
          'Image-library master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Shift_masters',
        description:
          'Shift_master master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Materials',
        description:
          'Material master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'Vendor_masters',
        description:
          'Vendor_master master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'QaComprehensiveFieldCoverage20261105s',
        description:
          'QaComprehensiveFieldCoverage20261105 master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'DemoFormTestings',
        description:
          'DemoFormTesting master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'StoreMasters',
        description:
          'StoreMaster master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'HqUsers',
        description:
          'HqUser master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'CentralVendors',
        description:
          'CentralVendor master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'ProductSkus',
        description:
          'ProductSku master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'CafeRecipes',
        description:
          'CafeRecipe master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'PricePlans',
        description:
          'PricePlan master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'StoreClusters',
        description:
          'StoreCluster master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'LoyaltySchemes',
        description:
          'LoyaltyScheme master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'StoreDevices',
        description:
          'StoreDevice master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'SalesInsights',
        description:
          'SalesInsight master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'BosStores',
        description:
          'BosStore master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'StockOrders',
        description:
          'StockOrder master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'StoreStaffAccounts',
        description:
          'StoreStaffAccount master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'LocalCampaigns',
        description:
          'LocalCampaign master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'ShiftRosters',
        description:
          'ShiftRoster master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },


      {
        name: 'OpsReports',
        description:
          'OpsReport master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },

      // HYGEN_SWAGGER_TAGS
    ],
  },
  // Paths to files containing OpenAPI definitions
  apis: [
    './src/application/routes/**/*.ts',
    './src/application/controllers/**/*.ts',
    './src/application/models/**/*.ts',
  ],
};

/**
 * Generate Swagger specification
 */
export const swaggerSpec = swaggerJsdoc(swaggerOptions);

/**
 * Swagger UI options
 */
export const swaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Node Architecture API Docs',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    docExpansion: 'none',
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
  },
};
