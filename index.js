const fastifyCore = require("@digital-retail/fastify-core");

const { getFastifyInstance } = require("./serverInstance");

const tracer = require("dd-trace");
tracer.init({ runtimeMetrics: true });

const startServer = async () => {
  const fastify = await getFastifyInstance();
  await fastifyCore.start(fastify);
};

startServer().catch((reason) => console.log(reason));
