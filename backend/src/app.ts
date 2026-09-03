// ============================================================
// Express Application Setup
// All middleware, security, and route registration happens here.
// ============================================================

import express, { Application, Request, Response } from 'express';
import path from 'path';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { apiLimiter } from './middleware/rateLimiter';
import { mongoSanitize } from './middleware/sanitize';
import { notFoundHandler } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes/index';
import logger from './utils/logger';

const app: Application = express();

// ---------------------------------------------------------------
// 1. Security Headers (Helmet)
// ---------------------------------------------------------------
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: env.isProduction,
  }),
);

// ---------------------------------------------------------------
// 2. CORS
// ---------------------------------------------------------------
// Normalize allowed origins — strip trailing slashes to avoid
// mismatches (browsers never send a trailing slash in Origin header).
const allowedOrigins = env.ALLOWED_ORIGINS.map((o) => o.replace(/\/+$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, mobile apps)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: Origin '${origin}' is not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ---------------------------------------------------------------
// 3. Request Logging (Morgan)
// ---------------------------------------------------------------
const morganFormat = env.isProduction ? 'combined' : 'dev';
app.use(
  morgan(morganFormat, {
    stream: { write: (message) => logger.http(message.trim()) },
    // Skip health-check routes from logs
    skip: (_req, res) => env.isProduction && res.statusCode < 400,
  }),
);

// ---------------------------------------------------------------
// 4. Body Parsers
// ---------------------------------------------------------------
// Capture raw body buffer BEFORE express.json() parses it.
// Required for HMAC signature verification on webhook routes
// (e.g. WhatsApp Cloud API X-Hub-Signature-256).
app.use(
  express.json({
    limit: '10kb',
    verify: (req: express.Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ---------------------------------------------------------------
// 5. Data Sanitization
// ---------------------------------------------------------------
// Strips MongoDB operators ($, .) from user input — Express 5 compatible
app.use(mongoSanitize);

// Prevent HTTP Parameter Pollution
app.use(hpp({ whitelist: ['sort', 'status', 'rentalType', 'fuelType', 'transmission'] }));

// ---------------------------------------------------------------
// 6. Global Rate Limiter
// ---------------------------------------------------------------
app.use(`/api/${env.API_VERSION}`, apiLimiter);

// ---------------------------------------------------------------
// 7. Health Check
// ---------------------------------------------------------------
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Izere Car Rental API is running',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ---------------------------------------------------------------
// 8. Swagger Docs (development only)
// ---------------------------------------------------------------
if (!env.isProduction) {
  app.use(
    `/api/${env.API_VERSION}/docs`,
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'Izere Car Rental API Docs',
      customCss: '.swagger-ui .topbar { display: none }',
    }),
  );
  logger.info(`Swagger docs available at /api/${env.API_VERSION}/docs`);
}

// ---------------------------------------------------------------
// 9. Static files — serve local uploads (fallback when Cloudinary not configured)
// ---------------------------------------------------------------
app.use(
  '/uploads',
  express.static(path.join(process.cwd(), 'src', 'uploads'), {
    maxAge: '7d',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  }),
);

// ---------------------------------------------------------------
// 10. API Routes
// ---------------------------------------------------------------
app.use(`/api/${env.API_VERSION}`, routes);

// ---------------------------------------------------------------
// 10. 404 + Global Error Handler (MUST be last)
// ---------------------------------------------------------------
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
