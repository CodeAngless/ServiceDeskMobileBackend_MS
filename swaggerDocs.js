import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Service Desk API",
      version: "1.0.0",
      description: "Mobile-first REST API for Hitachi Service Desk ticket management.",
    },
    servers: [
      {
        url: "http://localhost:3000/api/Service",
        description: "Local (Docker / Dev)",
      },
      {
        url: "http://pcv-demo.hitachi-systems-mc.com:3000/api/Service",
        description: "Production",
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
    security: [{ bearerAuth: [] }],
  },
  apis: ["./routes/swaggerRoutes/*.js"],
};

const swaggerSpecs = swaggerJsdoc(options);
export default swaggerSpecs;
