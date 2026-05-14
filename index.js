import app from './app.js';
import { poolPromise } from './config/dbConnections.js';

const port = process.env.PORT || 3000;

// ✅ Start server ONLY after DB pool is ready
const startServer = async () => {
  try {
    await poolPromise;
    console.log('✅ Database ready');

    app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${port}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server due to DB error', err);
    process.exit(1);
  }
};

startServer();





// import express from 'express';
// import cors from 'cors';
// import routes from './routes/routes.js';
// import swaggerUi from 'swagger-ui-express';
// import swaggerSpecs from './swaggerDocs.js';
// import { poolPromise } from './config/dbConnections.js';

// const port = process.env.PORT || 3000;
// const app = express();

// // Trust proxy (important for rate-limit, real IPs)
// // app.set('trust proxy', true);
// app.set('trust proxy', 1);
// // Middlewares
// app.use(cors());
// app.use(express.json());

// // Health check
// app.get('/api/Service', (req, res) => {
//   res.send('API is running');
// });

// // Routes
// app.use('/api/Service', routes);

// // Swagger
// app.use('/api/Service/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs));

// // Central error handler
// app.use((err, req, res, next) => {
//   console.error(err);
//   res.status(err.statusCode || 500).json({
//     message: err.message || 'Internal Server Error'
//   });
// });

// // ✅ Start server ONLY after DB pool is ready
// const startServer = async () => {
//   try {
//     await poolPromise; // ensure DB connection is established
//     console.log('✅ Database ready');

//     app.listen(port, '127.0.0.1', () => {
//       console.log(`🚀 Server running on port ${port}`);
//     });
//   } catch (err) {
//     console.error('❌ Failed to start server due to DB error', err);
//     process.exit(1);
//   }
// };

// startServer();
// export default app;
 


 

