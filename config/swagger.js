const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title:       'TWZ Ltd API',
      version:     '1.0.0',
      description: 'TZW Fire Extinguisher Management System',
      contact:     { name: 'RCA_USER_32' },
    },
    servers: [
      { url: process.env.GATEWAY_URL || 'http://localhost:8080', description: 'API Gateway (Docker)' },
      { url: 'http://localhost:5000', description: 'Monolith (npm start, SERVICE=all)' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http', scheme: 'bearer', bearerFormat: 'JWT',
          description: 'Obtain token from POST /api/v1/auth/login',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./routes/*.js'],
};

module.exports = swaggerJsdoc(options);
