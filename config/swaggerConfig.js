// import swaggerJsdoc from "swagger-jsdoc";
// import swaggerUi from "swagger-ui-express";
// import { fileURLToPath } from "url";
// import { dirname } from "path";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = dirname(__filename);

// const options = {
//   definition: {
//     openapi: "3.0.0",
//     info: {
//       title: "API Documentation",
//       version: "1.0.0",
//       description: "API documentation for your Node.js application",
//     },
//     servers: [
//       {
//         url: "http://pcv-demo.hitachi-systems-mc.com:3000",
//       },
//     ],
//   },
//   apis: [`${__dirname}/../routes/*.js`], // Adjust path to match your routes location
// };

// const swaggerSpec = swaggerJsdoc(options);

// const setupSwagger = (app) => {
//   app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// };

// export default setupSwagger;

import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Service Desk API Documentation",
      version: "1.0.0",
      description: "API documentation for your project",
    },
    servers: [
      {
        url: "http://pcv-demo.hitachi-systems-mc.com:3000", // Update this to match your running server
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./routes/*.js"], // Ensure this path correctly references your route files
};

const swaggerSpecs = swaggerJsdoc(options);
export default swaggerSpecs;
