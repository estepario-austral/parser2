"use strict";

const fp = require("fastify-plugin");
const { getStatusCode } = require("./statusCode");

module.exports = fp((fastify, opts, next) => {
  const Error = fastify.customError;
  fastify.setErrorHandler(async (error, request, reply) => {
    const { status } = error;
    let statusCode =
      Array.isArray(error) && error.length
        ? error[0].status
        : status ||
          error.statusCode ||
          reply.statusCode ||
          reply.res.statusCode ||
          "500";

    statusCode = getStatusCode(statusCode);
    let response = error;
    reply.code(statusCode).send(new Error(response));
  });
  next();
});
