const bearer = [{ bearerAuth: [] }];

const errorSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    message: { type: 'string', example: 'Something went wrong' },
    errors: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string' },
          message: { type: 'string' },
        },
      },
    },
  },
};

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
});

const errorResponses = {
  400: errorResponse('Bad request'),
  401: errorResponse('Authentication required or token invalid'),
  403: errorResponse('Insufficient permissions'),
  404: errorResponse('Resource not found'),
  409: errorResponse('Conflict'),
  422: errorResponse('Validation failed'),
  429: errorResponse('Rate limit exceeded'),
};

const successResponse = (description: string, dataSchema: object, withMeta = false) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Success' },
          data: dataSchema,
          ...(withMeta ? { meta: { $ref: '#/components/schemas/PaginationMeta' } } : {}),
        },
      },
    },
  },
});

const jsonBody = (schema: object) => ({
  required: true,
  content: { 'application/json': { schema } },
});

const pathParam = (name: string, description = '') => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string' },
});

const queryParam = (name: string, schema: object, description = '') => ({
  name,
  in: 'query',
  required: false,
  description,
  schema,
});

const pageLimitParams = [
  queryParam('page', { type: 'integer', minimum: 1, default: 1 }),
  queryParam('limit', { type: 'integer', minimum: 1, maximum: 100, default: 20 }),
];

const userSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', example: '665f1f77bcf86cd799439011' },
    name: { type: 'string', example: 'Aarav Sharma' },
    email: { type: 'string', format: 'email' },
    phone: { type: 'string' },
    bio: { type: 'string' },
    avatar: {
      type: 'object',
      nullable: true,
      properties: { url: { type: 'string' }, publicId: { type: 'string' } },
    },
    location: {
      type: 'object',
      properties: { city: { type: 'string' }, state: { type: 'string' } },
    },
    role: { type: 'string', enum: ['user', 'admin'] },
    rating: { type: 'number' },
    reviewCount: { type: 'integer' },
    isEmailVerified: { type: 'boolean' },
    isSuspended: { type: 'boolean' },
    isActive: { type: 'boolean' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const productSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    originalPrice: { type: 'number', nullable: true },
    category: {
      oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Category' }],
    },
    images: {
      type: 'array',
      items: {
        type: 'object',
        properties: { url: { type: 'string' }, publicId: { type: 'string' } },
      },
    },
    condition: { type: 'string', enum: ['new', 'like_new', 'good', 'fair'] },
    brand: { type: 'string' },
    location: {
      type: 'object',
      properties: { city: { type: 'string' }, state: { type: 'string' } },
    },
    seller: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
    status: { type: 'string', enum: ['active', 'sold', 'hidden', 'deleted'] },
    views: { type: 'integer' },
    isFeatured: { type: 'boolean' },
    specs: {
      type: 'array',
      items: {
        type: 'object',
        properties: { label: { type: 'string' }, value: { type: 'string' } },
      },
    },
    soldAt: { type: 'string', format: 'date-time', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const categorySchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    icon: { type: 'string' },
    isActive: { type: 'boolean' },
    sortOrder: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const tokensSchema = {
  type: 'object',
  properties: {
    accessToken: { type: 'string' },
    refreshToken: { type: 'string' },
    tokenType: { type: 'string', example: 'Bearer' },
    accessTokenExpiresIn: { type: 'integer', example: 900 },
    refreshTokenExpiresAt: { type: 'string', format: 'date-time' },
  },
};

const orderSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    product: { $ref: '#/components/schemas/Product' },
    buyer: { $ref: '#/components/schemas/User' },
    seller: { $ref: '#/components/schemas/User' },
    price: { type: 'number' },
    shippingAddress: {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        phone: { type: 'string' },
        addressLine1: { type: 'string' },
        addressLine2: { type: 'string' },
        city: { type: 'string' },
        state: { type: 'string' },
        postalCode: { type: 'string' },
      },
    },
    note: { type: 'string' },
    status: { type: 'string', enum: ['pending', 'accepted', 'rejected', 'cancelled'] },
    acceptedAt: { type: 'string', format: 'date-time', nullable: true },
    rejectedAt: { type: 'string', format: 'date-time', nullable: true },
    rejectionReason: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const notificationSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    recipient: { type: 'string' },
    type: {
      type: 'string',
      enum: ['order', 'listing', 'product', 'system', 'moderation'],
    },
    title: { type: 'string' },
    body: { type: 'string' },
    data: {
      type: 'object',
      properties: {
        conversationId: { type: 'string', nullable: true },
        productId: { type: 'string', nullable: true },
        reportId: { type: 'string', nullable: true },
      },
    },
    readAt: { type: 'string', format: 'date-time', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const reportSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    reporter: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
    targetType: { type: 'string', enum: ['product', 'user'] },
    targetId: { type: 'string' },
    reason: {
      type: 'string',
      enum: ['spam', 'fraud', 'inappropriate', 'counterfeit', 'harassment', 'other'],
    },
    description: { type: 'string' },
    status: { type: 'string', enum: ['pending', 'reviewed', 'resolved', 'dismissed'] },
    handledBy: { type: 'string', nullable: true },
    resolutionNote: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const productInputSchema = {
  type: 'object',
  required: ['title', 'description', 'price', 'category', 'condition'],
  properties: {
    title: { type: 'string', example: 'iPhone 13 128GB Midnight' },
    description: { type: 'string', example: 'Barely used, battery health 89%, box included.' },
    price: { type: 'number', example: 42000 },
    originalPrice: { type: 'number', nullable: true, example: 52000 },
    category: { type: 'string', example: '665f1f77bcf86cd799439011' },
    condition: { type: 'string', enum: ['new', 'like_new', 'good', 'fair'] },
    brand: { type: 'string', example: 'Apple' },
    location: {
      type: 'object',
      properties: { city: { type: 'string' }, state: { type: 'string' } },
    },
    specs: {
      type: 'array',
      items: {
        type: 'object',
        properties: { label: { type: 'string' }, value: { type: 'string' } },
      },
    },
    images: {
      type: 'array',
      description: 'Assets returned by POST /products/images. Files can also be uploaded directly.',
      items: {
        oneOf: [
          { type: 'string' },
          {
            type: 'object',
            properties: { url: { type: 'string' }, publicId: { type: 'string' } },
          },
        ],
      },
    },
  },
};

const multipartProductSchema = {
  type: 'object',
  required: ['title', 'description', 'price', 'category', 'condition'],
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    originalPrice: { type: 'number' },
    category: { type: 'string' },
    condition: { type: 'string', enum: ['new', 'like_new', 'good', 'fair'] },
    brand: { type: 'string' },
    location: { type: 'string', description: 'JSON string: {"city":"Mumbai","state":"Maharashtra"}' },
    specs: { type: 'string', description: 'JSON string array of {label,value}' },
    images: {
      type: 'array',
      items: { type: 'string', format: 'binary' },
      description: 'Up to 8 images (JPEG/PNG/WebP, max 5MB each)',
    },
  },
};

const reportInputSchema = {
  type: 'object',
  required: ['targetType', 'targetId', 'reason'],
  properties: {
    targetType: { type: 'string', enum: ['product', 'user'] },
    targetId: { type: 'string' },
    reason: {
      type: 'string',
      enum: ['spam', 'fraud', 'inappropriate', 'counterfeit', 'harassment', 'other'],
    },
    description: { type: 'string', maxLength: 1000 },
  },
};

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ReSell API',
    version: '1.0.0',
    description:
      'Backend API for the ReSell second-hand marketplace. Bearer-token authentication (no cookies). All responses use a consistent success/error envelope.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Products' },
    { name: 'Categories' },
    { name: 'Wishlist' },
    { name: 'Orders' },
    { name: 'Notifications' },
    { name: 'Reports' },
    { name: 'Admin' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      User: userSchema,
      Product: productSchema,
      Category: categorySchema,
      AuthTokens: tokensSchema,
      Order: orderSchema,
      Notification: notificationSchema,
      Report: reportSchema,
      ProductInput: productInputSchema,
      ReportInput: reportInputSchema,
      ErrorResponse: errorSchema,
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
          hasNextPage: { type: 'boolean' },
          hasPrevPage: { type: 'boolean' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          200: successResponse('Server health', {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              uptime: { type: 'integer' },
              timestamp: { type: 'string', format: 'date-time' },
              environment: { type: 'string' },
              database: { type: 'string' },
            },
          }),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 60 },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8, maxLength: 72 },
            phone: { type: 'string', maxLength: 20 },
          },
        }),
        responses: {
          201: successResponse('Account created', {
            type: 'object',
            properties: {
              user: { $ref: '#/components/schemas/User' },
              tokens: { $ref: '#/components/schemas/AuthTokens' },
              verificationToken: { type: 'string', description: 'Development only' },
            },
          }),
          409: errorResponse('Email already registered'),
          422: errorResponse('Validation failed'),
          429: errorResponse('Rate limit exceeded'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: jsonBody({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        }),
        responses: {
          200: successResponse('Logged in', {
            type: 'object',
            properties: {
              user: { $ref: '#/components/schemas/User' },
              tokens: { $ref: '#/components/schemas/AuthTokens' },
            },
          }),
          401: errorResponse('Invalid email or password'),
          403: errorResponse('Account suspended or deactivated'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and get a new access token',
        requestBody: jsonBody({
          type: 'object',
          required: ['refreshToken'],
          properties: { refreshToken: { type: 'string' } },
        }),
        responses: {
          200: successResponse('Token refreshed', {
            type: 'object',
            properties: {
              user: { $ref: '#/components/schemas/User' },
              tokens: { $ref: '#/components/schemas/AuthTokens' },
            },
          }),
          401: errorResponse('Invalid, expired, or reused refresh token'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke a refresh token',
        requestBody: jsonBody({
          type: 'object',
          required: ['refreshToken'],
          properties: { refreshToken: { type: 'string' } },
        }),
        responses: { 200: successResponse('Logged out', { type: 'object', properties: { revoked: { type: 'boolean' } } }) },
      },
    },
    '/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke all refresh tokens for the current user',
        security: bearer,
        responses: {
          200: successResponse('All sessions revoked', {
            type: 'object',
            properties: { revokedCount: { type: 'integer' } },
          }),
          401: errorResponse('Authentication required'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get the authenticated user',
        security: bearer,
        responses: {
          200: successResponse('Current user', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
          401: errorResponse('Authentication required'),
        },
      },
    },
    '/auth/verify-email': {
      post: {
        tags: ['Auth'],
        summary: 'Verify email with a token',
        requestBody: jsonBody({
          type: 'object',
          required: ['token'],
          properties: { token: { type: 'string' } },
        }),
        responses: {
          200: successResponse('Email verified', {
            type: 'object',
            properties: { verified: { type: 'boolean' } },
          }),
          400: errorResponse('Invalid or expired token'),
        },
      },
    },
    '/auth/resend-verification': {
      post: {
        tags: ['Auth'],
        summary: 'Resend email verification',
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } },
        }),
        responses: { 200: successResponse('Verification email queued', { type: 'object' }) },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset email',
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } },
        }),
        responses: { 200: successResponse('Reset email queued', { type: 'object' }) },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password with a token',
        requestBody: jsonBody({
          type: 'object',
          required: ['token', 'password'],
          properties: {
            token: { type: 'string' },
            password: { type: 'string', minLength: 8, maxLength: 72 },
          },
        }),
        responses: {
          200: successResponse('Password reset', {
            type: 'object',
            properties: { reset: { type: 'boolean' } },
          }),
          400: errorResponse('Invalid or expired token'),
        },
      },
    },
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Get my profile',
        security: bearer,
        responses: {
          200: successResponse('Current user', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
        },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update my profile',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 60 },
            bio: { type: 'string', maxLength: 160 },
            phone: { type: 'string', maxLength: 20 },
            location: {
              type: 'object',
              properties: { city: { type: 'string' }, state: { type: 'string' } },
            },
          },
        }),
        responses: {
          200: successResponse('Profile updated', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
          422: errorResponse('Validation failed'),
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Deactivate my account',
        security: bearer,
        responses: {
          200: successResponse('Account deactivated', {
            type: 'object',
            properties: { deactivated: { type: 'boolean' } },
          }),
        },
      },
    },
    '/users/me/avatar': {
      post: {
        tags: ['Users'],
        summary: 'Upload a profile image',
        security: bearer,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['avatar'],
                properties: { avatar: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
        responses: {
          200: successResponse('Avatar updated', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
          413: errorResponse('File too large'),
          422: errorResponse('Invalid image type'),
        },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get a public user profile',
        parameters: [pathParam('id', 'User id')],
        responses: {
          200: successResponse('User profile', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
          404: errorResponse('User not found'),
        },
      },
    },
    '/users/{id}/products': {
      get: {
        tags: ['Users'],
        summary: 'Get a seller profile active listings',
        parameters: [pathParam('id', 'Seller id'), ...pageLimitParams],
        responses: {
          200: successResponse(
            'Seller listings',
            { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } },
            true,
          ),
          404: errorResponse('Seller not found'),
        },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'Browse, search, filter, and sort active listings',
        parameters: [
          queryParam('q', { type: 'string' }, 'Full-text search'),
          queryParam('category', { type: 'string' }, 'Category id or slug'),
          queryParam('minPrice', { type: 'number' }),
          queryParam('maxPrice', { type: 'number' }),
          queryParam('condition', { type: 'string' }, 'Comma-separated: new,like_new,good,fair'),
          queryParam('city', { type: 'string' }),
          queryParam('brand', { type: 'string' }),
          queryParam('seller', { type: 'string' }),
          queryParam('featured', { type: 'boolean' }),
          queryParam('sort', {
            type: 'string',
            enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'popular', 'relevance'],
            default: 'newest',
          }),
          ...pageLimitParams,
        ],
        responses: {
          200: successResponse(
            'Listings',
            { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } },
            true,
          ),
          422: errorResponse('Invalid filters'),
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Create a listing (JSON with uploaded assets or multipart with files)',
        security: bearer,
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProductInput' } },
            'multipart/form-data': { schema: multipartProductSchema },
          },
        },
        responses: {
          201: successResponse('Listing created', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
          413: errorResponse('File too large'),
          422: errorResponse('Validation failed'),
        },
      },
    },
    '/products/images': {
      post: {
        tags: ['Products'],
        summary: 'Upload listing images before creating/updating a listing',
        security: bearer,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['images'],
                properties: {
                  images: { type: 'array', items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: {
          201: successResponse('Images uploaded', {
            type: 'object',
            properties: {
              images: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { url: { type: 'string' }, publicId: { type: 'string' } },
                },
              },
            },
          }),
        },
      },
    },
    '/products/my/listings': {
      get: {
        tags: ['Products'],
        summary: 'Get my listings',
        security: bearer,
        parameters: [
          queryParam('status', { type: 'string', enum: ['active', 'sold', 'hidden', 'deleted'] }),
          queryParam('sort', {
            type: 'string',
            enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'popular'],
          }),
          ...pageLimitParams,
        ],
        responses: {
          200: successResponse(
            'My listings',
            { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } },
            true,
          ),
        },
      },
    },
    '/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get a listing by id',
        parameters: [pathParam('id', 'Product id')],
        responses: {
          200: successResponse('Listing', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
          404: errorResponse('Listing not found'),
        },
      },
      patch: {
        tags: ['Products'],
        summary: 'Update my listing',
        security: bearer,
        parameters: [pathParam('id', 'Product id')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  ...productInputSchema.properties,
                  removeImagePublicIds: { type: 'array', items: { type: 'string' } },
                },
              },
            },
            'multipart/form-data': {
              schema: {
                ...multipartProductSchema,
                properties: {
                  ...multipartProductSchema.properties,
                  removeImagePublicIds: { type: 'string', description: 'JSON string array' },
                },
              },
            },
          },
        },
        responses: {
          200: successResponse('Listing updated', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
          403: errorResponse('Not the listing owner'),
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Delete my listing',
        security: bearer,
        parameters: [pathParam('id', 'Product id')],
        responses: {
          200: successResponse('Listing deleted', {
            type: 'object',
            properties: { deleted: { type: 'boolean' } },
          }),
          403: errorResponse('Not the listing owner'),
        },
      },
    },
    '/products/{id}/sold': {
      patch: {
        tags: ['Products'],
        summary: 'Mark my listing as sold',
        security: bearer,
        parameters: [pathParam('id', 'Product id')],
        responses: {
          200: successResponse('Listing marked as sold', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
        },
      },
    },
    '/products/{id}/hide': {
      patch: {
        tags: ['Products'],
        summary: 'Hide my listing',
        security: bearer,
        parameters: [pathParam('id', 'Product id')],
        responses: {
          200: successResponse('Listing hidden', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
        },
      },
    },
    '/products/{id}/unhide': {
      patch: {
        tags: ['Products'],
        summary: 'Unhide my listing',
        security: bearer,
        parameters: [pathParam('id', 'Product id')],
        responses: {
          200: successResponse('Listing active', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
        },
      },
    },
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List active categories',
        responses: {
          200: successResponse('Categories', {
            type: 'object',
            properties: { categories: { type: 'array', items: { $ref: '#/components/schemas/Category' } } },
          }),
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Create a category (admin)',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            icon: { type: 'string' },
            isActive: { type: 'boolean' },
            sortOrder: { type: 'integer' },
          },
        }),
        responses: {
          201: successResponse('Category created', {
            type: 'object',
            properties: { category: { $ref: '#/components/schemas/Category' } },
          }),
          403: errorResponse('Admin only'),
        },
      },
    },
    '/categories/{id}': {
      get: {
        tags: ['Categories'],
        summary: 'Get a category by id or slug',
        parameters: [pathParam('id', 'Category id or slug')],
        responses: {
          200: successResponse('Category', {
            type: 'object',
            properties: { category: { $ref: '#/components/schemas/Category' } },
          }),
          404: errorResponse('Category not found'),
        },
      },
      patch: {
        tags: ['Categories'],
        summary: 'Update a category (admin)',
        security: bearer,
        parameters: [pathParam('id', 'Category id or slug')],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            icon: { type: 'string' },
            isActive: { type: 'boolean' },
            sortOrder: { type: 'integer' },
          },
        }),
        responses: {
          200: successResponse('Category updated', {
            type: 'object',
            properties: { category: { $ref: '#/components/schemas/Category' } },
          }),
        },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Delete an unused category (admin)',
        security: bearer,
        parameters: [pathParam('id', 'Category id or slug')],
        responses: {
          200: successResponse('Category deleted', {
            type: 'object',
            properties: { deleted: { type: 'boolean' } },
          }),
          409: errorResponse('Category is in use'),
        },
      },
    },
    '/wishlist': {
      get: {
        tags: ['Wishlist'],
        summary: 'Get my wishlist',
        security: bearer,
        parameters: pageLimitParams,
        responses: {
          200: successResponse(
            'Wishlist',
            { type: 'object', properties: { items: { type: 'array', items: { type: 'object' } } } },
            true,
          ),
        },
      },
    },
    '/wishlist/{productId}': {
      get: {
        tags: ['Wishlist'],
        summary: 'Check whether a product is wishlisted',
        security: bearer,
        parameters: [pathParam('productId')],
        responses: {
          200: successResponse('Wishlist status', {
            type: 'object',
            properties: { wishlisted: { type: 'boolean' } },
          }),
        },
      },
      post: {
        tags: ['Wishlist'],
        summary: 'Add a product to my wishlist',
        security: bearer,
        parameters: [pathParam('productId')],
        responses: {
          201: successResponse('Added to wishlist', { type: 'object' }),
          404: errorResponse('Listing not found'),
        },
      },
      delete: {
        tags: ['Wishlist'],
        summary: 'Remove a product from my wishlist',
        security: bearer,
        parameters: [pathParam('productId')],
        responses: {
          200: successResponse('Removed from wishlist', {
            type: 'object',
            properties: { removed: { type: 'boolean' } },
          }),
        },
      },
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List orders for the current user (buyer or seller)',
        security: bearer,
        parameters: [
          ...pageLimitParams,
          queryParam('role', { type: 'string', enum: ['buyer', 'seller'] }),
          queryParam('status', { type: 'string', enum: ['pending', 'accepted', 'rejected', 'cancelled'] }),
        ],
        responses: {
          200: successResponse(
            'Orders',
            {
              type: 'object',
              properties: {
                items: { type: 'array', items: { $ref: '#/components/schemas/Order' } },
              },
            },
            true,
          ),
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Create a buy request order for an active listing',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          required: ['productId', 'shippingAddress'],
          properties: {
            productId: { type: 'string' },
            shippingAddress: {
              type: 'object',
              required: ['fullName', 'phone', 'addressLine1', 'city', 'state', 'postalCode'],
              properties: {
                fullName: { type: 'string' },
                phone: { type: 'string' },
                addressLine1: { type: 'string' },
                addressLine2: { type: 'string' },
                city: { type: 'string' },
                state: { type: 'string' },
                postalCode: { type: 'string' },
              },
            },
            note: { type: 'string', maxLength: 500 },
          },
        }),
        responses: {
          201: successResponse('Order created', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get a single order by id',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
          403: errorResponse('Not authorized'),
        },
      },
    },
    '/orders/{id}/accept': {
      patch: {
        tags: ['Orders'],
        summary: 'Seller accepts a pending order',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order accepted', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/{id}/reject': {
      patch: {
        tags: ['Orders'],
        summary: 'Seller rejects a pending order',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        requestBody: jsonBody({
          type: 'object',
          properties: { reason: { type: 'string', maxLength: 300 } },
        }),
        responses: {
          200: successResponse('Order rejected', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/{id}/cancel': {
      patch: {
        tags: ['Orders'],
        summary: 'Buyer cancels a pending order',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order cancelled', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'Get my notifications',
        security: bearer,
        parameters: [
          ...pageLimitParams,
          queryParam('unreadOnly', { type: 'boolean' }),
        ],
        responses: {
          200: successResponse(
            'Notifications',
            {
              type: 'object',
              properties: {
                notifications: { type: 'array', items: { $ref: '#/components/schemas/Notification' } },
              },
            },
            true,
          ),
        },
      },
    },
    '/notifications/unread-count': {
      get: {
        tags: ['Notifications'],
        summary: 'Get unread notification count',
        security: bearer,
        responses: {
          200: successResponse('Unread count', {
            type: 'object',
            properties: { unreadCount: { type: 'integer' } },
          }),
        },
      },
    },
    '/notifications/read-all': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
        security: bearer,
        responses: {
          200: successResponse('All notifications read', {
            type: 'object',
            properties: { updated: { type: 'integer' } },
          }),
        },
      },
    },
    '/notifications/{id}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark a notification as read',
        security: bearer,
        parameters: [pathParam('id')],
        responses: {
          200: successResponse('Notification read', {
            type: 'object',
            properties: { notification: { $ref: '#/components/schemas/Notification' } },
          }),
          404: errorResponse('Notification not found'),
        },
      },
    },
    '/notifications/{id}': {
      delete: {
        tags: ['Notifications'],
        summary: 'Delete a notification',
        security: bearer,
        parameters: [pathParam('id')],
        responses: {
          200: successResponse('Notification deleted', {
            type: 'object',
            properties: { deleted: { type: 'boolean' } },
          }),
        },
      },
    },
    '/notifications/push-token': {
      post: {
        tags: ['Notifications'],
        summary: 'Register an Expo push token',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          required: ['token'],
          properties: { token: { type: 'string' } },
        }),
        responses: {
          200: successResponse('Push token registered', {
            type: 'object',
            properties: { registered: { type: 'boolean' } },
          }),
        },
      },
      delete: {
        tags: ['Notifications'],
        summary: 'Remove an Expo push token',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          required: ['token'],
          properties: { token: { type: 'string' } },
        }),
        responses: {
          200: successResponse('Push token removed', {
            type: 'object',
            properties: { removed: { type: 'boolean' } },
          }),
        },
      },
    },
    '/reports': {
      post: {
        tags: ['Reports'],
        summary: 'Report a product or user',
        security: bearer,
        requestBody: jsonBody({ $ref: '#/components/schemas/ReportInput' }),
        responses: {
          201: successResponse('Report submitted', {
            type: 'object',
            properties: { report: { $ref: '#/components/schemas/Report' } },
          }),
          409: errorResponse('Duplicate active report'),
          422: errorResponse('Cannot report yourself or your own listing'),
        },
      },
    },
    '/reports/my': {
      get: {
        tags: ['Reports'],
        summary: 'Get my submitted reports',
        security: bearer,
        parameters: pageLimitParams,
        responses: {
          200: successResponse(
            'My reports',
            {
              type: 'object',
              properties: { reports: { type: 'array', items: { $ref: '#/components/schemas/Report' } } },
            },
            true,
          ),
        },
      },
    },
    '/admin/reports': {
      get: {
        tags: ['Admin'],
        summary: 'List reports (admin)',
        security: bearer,
        parameters: [
          queryParam('status', {
            type: 'string',
            enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
          }),
          queryParam('targetType', { type: 'string', enum: ['product', 'user'] }),
          ...pageLimitParams,
        ],
        responses: {
          200: successResponse(
            'Reports',
            {
              type: 'object',
              properties: { reports: { type: 'array', items: { $ref: '#/components/schemas/Report' } } },
            },
            true,
          ),
          403: errorResponse('Admin only'),
        },
      },
    },
    '/admin/reports/{id}': {
      patch: {
        tags: ['Admin'],
        summary: 'Update report status (admin)',
        security: bearer,
        parameters: [pathParam('id')],
        requestBody: jsonBody({
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['pending', 'reviewed', 'resolved', 'dismissed'] },
            resolutionNote: { type: 'string', maxLength: 1000 },
          },
        }),
        responses: {
          200: successResponse('Report updated', {
            type: 'object',
            properties: { report: { $ref: '#/components/schemas/Report' } },
          }),
        },
      },
    },
    '/admin/products/{id}/moderate': {
      patch: {
        tags: ['Admin'],
        summary: 'Moderate a listing (admin)',
        security: bearer,
        parameters: [pathParam('id')],
        requestBody: jsonBody({
          type: 'object',
          required: ['action'],
          properties: {
            action: { type: 'string', enum: ['hide', 'restore', 'delete', 'feature', 'unfeature'] },
            reason: { type: 'string', maxLength: 500 },
          },
        }),
        responses: {
          200: successResponse('Listing moderated', {
            type: 'object',
            properties: { product: { $ref: '#/components/schemas/Product' } },
          }),
        },
      },
    },
    '/admin/users/{id}/suspend': {
      patch: {
        tags: ['Admin'],
        summary: 'Suspend or reinstate a user (admin)',
        security: bearer,
        parameters: [pathParam('id')],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            suspend: { type: 'boolean', default: true },
            reason: { type: 'string', maxLength: 500 },
          },
        }),
        responses: {
          200: successResponse('User moderation applied', {
            type: 'object',
            properties: { user: { $ref: '#/components/schemas/User' } },
          }),
          403: errorResponse('Admin accounts cannot be suspended'),
        },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List users (admin)',
        security: bearer,
        parameters: [
          queryParam('q', { type: 'string' }),
          queryParam('status', { type: 'string', enum: ['active', 'suspended', 'deactivated'] }),
          ...pageLimitParams,
        ],
        responses: {
          200: successResponse(
            'Users',
            { type: 'object', properties: { users: { type: 'array', items: { $ref: '#/components/schemas/User' } } } },
            true,
          ),
        },
      },
    },
    '/admin/stats': {
      get: {
        tags: ['Admin'],
        summary: 'Get moderation and platform statistics (admin)',
        security: bearer,
        responses: {
          200: successResponse('Statistics', { type: 'object' }),
        },
      },
    },
  },
};
