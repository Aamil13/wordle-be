# Backend Project Structure Rules

This file defines the architecture, folder structure, and coding conventions for Node.js/Express/TypeScript backend projects following the modular pattern used in be-wordle.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Cache**: Redis (ioredis)
- **Authentication**: JWT with bcryptjs
- **Validation**: Joi
- **Logging**: Winston
- **Email**: Nodemailer
- **Security**: helmet, cors, hpp, express-rate-limit
- **Dev Tools**: ts-node-dev, ESLint, Prettier

## Project Structure

```
project-root/
├── src/
│   ├── app.ts                    # Express app configuration
│   ├── server.ts                 # Server entry point
│   ├── config/                   # Configuration files
│   │   ├── env.ts               # Environment variables
│   │   ├── db.ts                # Database connection
│   │   └── redis.ts             # Redis connection
│   ├── middlewares/              # Global middlewares
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── validate.middleware.ts
│   │   └── rateLimiter.middleware.ts
│   ├── modules/                  # Feature modules (see below)
│   │   ├── auth/
│   │   ├── [feature]/
│   │   └── ...
│   ├── routes/                   # API routes
│   │   └── v1/
│   │       ├── index.ts         # Route aggregator
│   │       └── [feature].route.ts
│   ├── utils/                    # Utility functions
│   │   ├── catchAsync.ts
│   │   ├── logger.ts
│   │   └── email.ts
│   └── types/                    # Type definitions
│       └── *.d.ts
├── scripts/                      # Utility scripts
│   ├── create-module.ts
│   └── create-empty-module.ts
├── logs/                         # Log files (gitignored)
├── dist/                         # Compiled output (gitignored)
├── Dockerfile
├── package.json
├── tsconfig.json
├── .eslintrc.js
├── .prettierrc
└── README.md
```

## Module Structure

Each feature module in `src/modules/[feature]/` follows this structure:

```
[feature]/
├── index.ts                      # Module barrel exports
├── [feature].controller.ts       # Route handlers
├── [feature].service.ts          # Business logic
├── [feature].model.ts            # Mongoose schema & model
├── [feature].interface.ts        # TypeScript interfaces
└── [feature].validate.ts         # Joi validation schemas
```

### Module File Responsibilities

1. **index.ts** - Export all module components:
   ```typescript
   import * as featureController from './feature.controller';
   import * as featureValidation from './feature.validate';
   import * as featureService from './feature.service';
   export { featureController, featureValidation, featureService };
   export { FeatureModel } from './feature.model';
   ```

2. **[feature].controller.ts** - Handle HTTP requests/responses:
   - Import `catchAsync` wrapper for async error handling
   - Export named functions for each route handler
   - Return consistent response format: `{ status, message, data }`
   - Use http-status constants
   - Delegate business logic to service layer

3. **[feature].service.ts** - Business logic:
   - Export named functions for operations
   - Throw `AppError` for domain errors
   - Handle database operations
   - Transform data for responses
   - No direct request/response handling

4. **[feature].model.ts** - Database schema:
   - Define Mongoose schema
   - Add indexes where needed
   - Include schema methods and statics
   - Export typed model
   - Use lowercase, trim, and validation rules

5. **[feature].interface.ts** - TypeScript types:
   - Define document interfaces extending Mongoose.Document
   - Define input/output DTOs
   - Define enums for constants
   - Export all types

6. **[feature].validate.ts** - Joi schemas:
   - Export validation schemas as objects
   - Use meaningful names ending with `Schema`
   - Validate request body, params, query as needed
   - Include custom error messages

## Routing Convention

Routes are organized by API version in `src/routes/v1/`:

1. **[feature].route.ts** - Feature routes:
   ```typescript
   import { Router } from 'express';
   import { validate } from '../../middlewares/validate.middleware';
   import { authenticate } from '../../middlewares/auth.middleware';
   import { featureController, featureValidation } from '../../modules/feature';
   
   const router = Router();
   
   router.post('/', 
     validate(featureValidation.createSchema), 
     authenticate,
     featureController.create
   );
   
   export default router;
   ```

2. **index.ts** - Route aggregator:
   ```typescript
   import { Router } from 'express';
   import featureRoute from './feature.route';
   
   const router = Router();
   
   interface IRoute {
     path: string;
     route: Router;
   }
   
   const defaultIRoute: IRoute[] = [
     { path: '/feature', route: featureRoute },
   ];
   
   defaultIRoute.forEach((route) => {
     router.use(route.path, route.route);
   });
   
   export default router;
   ```

## Configuration

### Environment Variables (src/config/env.ts)
- Load and validate all environment variables
- Export typed config object
- Use dotenv for loading .env files
- Include: port, nodeEnv, database, redis, jwt, email config

### Database (src/config/db.ts)
- Export `connectDB()` async function
- Use Mongoose with TypeScript
- Log connection status
- Handle connection errors

### Redis (src/config/redis.ts)
- Export `connectRedis()` async function
- Export redis client instance
- Configure connection options
- Handle connection events

## Middleware Patterns

### Error Handling
- Custom `AppError` class with statusCode and extras
- Global error handler middleware (last in chain)
- Use `catchAsync` wrapper for async route handlers
- Log all errors with Winston

### Validation
- Use Joi schemas for request validation
- Validate middleware checks body/params/query
- Return 400 with validation errors
- Apply before controller execution

### Authentication
- JWT-based authentication
- Middleware adds user to request object
- Export `AuthRequest` interface extending `Request`
- Protect routes by adding `authenticate` middleware

### Rate Limiting
- Global rate limiter for all routes
- Specific limiters for sensitive endpoints (auth, etc.)
- Use express-rate-limit with Redis store

## TypeScript Configuration

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "baseUrl": ".",
    "paths": {
      "src/*": ["src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "scripts"]
}
```

## Code Style

### ESLint Configuration
- Parser: @typescript-eslint/parser
- Extends: @typescript-eslint/recommended, prettier
- Rules:
  - Prettier errors
  - Unused vars with `^_` ignore pattern
  - Explicit return types (warn)
  - No console (warn)

### Prettier Configuration
```json
{
  "semi": true,
  "trailingComma": "all",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "always"
}
```

## Naming Conventions

- **Files**: lowercase with feature prefix, e.g., `auth.controller.ts`
- **Folders**: lowercase, e.g., `middlewares`, `modules`
- **Interfaces**: PascalCase with `I` prefix, e.g., `IUser`, `ILoginInput`
- **Types**: PascalCase
- **Enums**: PascalCase
- **Functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE or camelCase for config objects
- **Models**: PascalCase ending with `Model`, e.g., `UserModel`
- **Routes**: kebab-case in URLs, e.g., `/api/v1/forgot-password`

## Response Format

All API responses follow this structure:

### Success Response
```json
{
  "status": "success",
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response
```json
{
  "status": "error",
  "message": "Error description"
}
```

## Security Best Practices

1. **Helmet**: Enable security headers
2. **CORS**: Configure allowed origins
3. **Rate Limiting**: Protect against brute force
4. **HPP**: Prevent HTTP parameter pollution
5. **Body Limit**: Restrict request body size (10kb default)
6. **Password Hashing**: Use bcryptjs with salt rounds
7. **JWT**: Sign tokens with secret and expiration
8. **Validation**: Sanitize all inputs with Joi
9. **Error Messages**: Don't expose stack traces in production

## Logging

- Use Winston for structured logging
- Log levels: error, warn, info, debug
- Separate log files: combined.log, error.log
- Include timestamps and log levels
- Use Morgan for HTTP request logging

## Scripts Convention

**package.json scripts:**
```json
{
  "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
  "build": "tsc",
  "start": "node dist/server.js",
  "lint": "eslint src/**/*.ts",
  "lint:fix": "eslint src/**/*.ts --fix",
  "format": "prettier --write src/**/*.ts"
}
```

## Server Setup Pattern

**app.ts** - Express configuration:
1. Security middleware (helmet, cors, hpp, rate limit)
2. Body parsing (json, urlencoded)
3. Utility middleware (compression, morgan)
4. Health check endpoint
5. API routes
6. Error handler (last)

**server.ts** - Server initialization:
1. Connect to database
2. Connect to Redis
3. Start Express server
4. Log startup info

## Module Creation

Use scripts to generate new modules:
- `npm run module:create` - Create full module with all files
- `npm run generate-empty-module` - Create empty module structure

## Import Order

1. External packages (express, mongoose, etc.)
2. Config files
3. Middlewares
4. Modules/Services
5. Utils
6. Types/Interfaces

## Common Utilities

### catchAsync
Wraps async route handlers to catch errors:
```typescript
const catchAsync = (fn: AsyncRequestHandler): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
```

### AppError
Custom error class with status code:
```typescript
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public extras?: Record<string, any>
  ) {
    super(message);
    this.name = 'AppError';
  }
}
```

## Testing Pattern

- Write tests alongside features
- Use meaningful test descriptions
- Test happy paths and edge cases
- Mock external dependencies
- Test error scenarios

## Documentation

- README.md with setup instructions
- API documentation (consider Swagger/OpenAPI)
- Inline comments for complex logic
- JSDoc for public functions
- Interface documentation for types

## Git Workflow

- Keep node_modules, dist, logs out of git
- Use meaningful commit messages
- Branch naming: feature/, bugfix/, hotfix/
- Review before merging to main
- Tag releases with semantic versioning

## Docker

- Multi-stage builds for production
- Separate development and production Dockerfiles
- Use .dockerignore for node_modules, dist
- Set NODE_ENV appropriately
- Use non-root user in production

## Environment-Specific Behavior

- Development: Detailed logs, no caching, auto-reload
- Production: Minimal logs, caching, clustering
- Use NODE_ENV to toggle behavior
- Never commit .env files
- Provide .env.example template
