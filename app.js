import express from 'express';
import cors from 'cors';
import routes from './routes/routes.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpecs from './swaggerDocs.js';
import errorMiddleware from './middleware/error.middleware.js';

const app = express();

// Trust proxy
app.set('trust proxy', 1);

// Middlewares
app.use(cors());
app.use(express.json());

// ✅ Health check (for Smoke Test)
app.get('/api/Service/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

// Routes
app.use('/api/Service', routes);

// Swagger
app.use(
  '/api/Service/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpecs)
);

// Central error handler
app.use(errorMiddleware);

export default app;
