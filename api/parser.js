const {
  OK,
  INTERNAL_SERVER_ERROR,
  UNPROCESSABLE_ENTITY,
} = require("http-status-codes");
const buildMockJson = require("../utilities/buildMockJson");
const { buildAll } = require("../builders/jarvisPromotionBuilder");
const { processPromotions } = require("../fetchAPI/processPromotion");
const { processCoupons } = require("../fetchAPI/processCoupon");
const { processDiscountLists } = require("../fetchAPI/processDiscountList");
const { processNotifications } = require("../fetchAPI/processNotification");
const { logAll } = require("../utilities/logHandler");
const { v4: uuidv4 } = require("uuid");
const {
  isEnabled,
  PROCESS_FULL_SNAPSHOT,
  VALIDATE_PROMOTION_TEMPLATE,
  BYPASS_GCP_PUBLISHING,
  ENABLE_NOTIFICATION_PROCESSING,
} = require("../utilities/togglesHandler");
const {
  operations: { DISABLE },
  resources: {
    exceptionMessages: {
      invalidPromotion: { base: invalidPromotionBase },
    },
  },
} = require("../constants");

const {
  publishPromotionEvent,
} = require("../pubsub/helpers/pushMessageToTopic");
const { validateTemplate } = require("../utilities/templateValidator");
const {
  PUBSUB_PUBLISH_FULL_SNAPSHOT_PANGUI_PROMOTION,
} = require("../config/pubsub");
const { disablePromotions } = require("../fetchAPI/disablePromotion");

const parserEndpoint = async (fastify) => {
  const publishPromotion = async (traceHeaders, data) => {
    if (isEnabled(BYPASS_GCP_PUBLISHING)) {
      try {
        const fileName = process.env.MOCK_FILE_ROUTE;
        const jarvisPromotionWithCoupon = await processCoupons(
          fastify,
          data,
          traceHeaders,
          fileName
        );
        await logAndNotify(
          fastify,
          jarvisPromotionWithCoupon.rejected,
          traceHeaders
        );
        if (jarvisPromotionWithCoupon.rejected.length > 0) {
          fastify.log.info({
            message: "Coupon promotion rejected by the parser",
            traceHeaders,
          });
        }

        const jarvisPromotionWithDiscountList = await processDiscountLists(
          fastify,
          jarvisPromotionWithCoupon.fullfilled,
          traceHeaders,
          fileName
        );
        await logAndNotify(
          fastify,
          jarvisPromotionWithDiscountList.rejected,
          traceHeaders
        );
        if (jarvisPromotionWithDiscountList.rejected.length > 0) {
          fastify.log.info({
            message: "Discount list rejected by the parser",
            traceHeaders,
          });
        }

        const jarvisPromotionsResponse = await processPromotions(
          fastify,
          jarvisPromotionWithDiscountList.fullfilled,
          traceHeaders,
          fileName
        );
        await logAndNotify(
          fastify,
          jarvisPromotionsResponse.rejected,
          traceHeaders
        );

        if (jarvisPromotionsResponse.fullfilled.length > 0) {
          fastify.log.info({
            message: "Promotion creation completed successfully",
            traceHeaders,
          });
        } else if (jarvisPromotionsResponse.rejected.length > 0) {
          fastify.log.info({
            message: "Promotion processing rejected by the parser",
            traceHeaders,
          });
        }
      } catch (error) {
        fastify.log.error({
          level: "error",
          message: error ? `${error}` : `Error occured in promotion processing`,
          details: error,
          traceHeaders,
        });
      }
    } else {
      await publishPromotionEvent(
        fastify,
        traceHeaders,
        PUBSUB_PUBLISH_FULL_SNAPSHOT_PANGUI_PROMOTION,
        data
      );
    }
  };

  const parsePromotion = async (_req, reply, publish = false) => {
    try {
      const messageId = uuidv4();
      const traceHeaders = { messageId };
      const { buildJsonObject } = buildMockJson(fastify, traceHeaders);
      const entryData = await buildJsonObject();

      // Handle empty data after filtering (e.g., all promotions have [NO_SEND] prefix)
      if (!entryData || entryData.length === 0) {
        fastify.log.info({
          message: "No promotions to process after filtering",
          traceHeaders,
        });
        reply.code(OK).send([]);
        return;
      }

      if (
        entryData[0].promociones === "full" &&
        !isEnabled(PROCESS_FULL_SNAPSHOT)
      ) {
        fastify.log.info({
          message:
            "Ignoring full snapshot file: Processing of full snapshots is disabled",
          traceHeaders,
        });
        reply.code(OK).send({});
      } else if (
        entryData[0].promociones === "parcial" &&
        entryData[0].operacion === DISABLE
      ) {
        fastify.log.info({
          message: "Processing deactivation file",
          traceHeaders,
        });

        if (publish === true) {
          const jarvisPromotions = await disablePromotions(
            fastify,
            entryData,
            traceHeaders,
            process.env.MOCK_FILE_ROUTE
          );

          await logAndNotify(fastify, jarvisPromotions.rejected, traceHeaders);

          if (jarvisPromotions.fullfilled.length > 0) {
            fastify.log.info({
              message: "Promotion deactivation completed successfully",
              traceHeaders,
            });
          } else if (jarvisPromotions.rejected.length > 0) {
            fastify.log.info({
              message: "Promotion deactivation rejected by the parser",
              traceHeaders,
            });
          }

          if (
            jarvisPromotions.rejected.length > 0 &&
            jarvisPromotions.fullfilled.length === 0
          ) {
            reply.code(UNPROCESSABLE_ENTITY).send(jarvisPromotions.rejected);
          } else {
            reply.code(OK).send(jarvisPromotions.fullfilled);
          }
        } else {
          reply.code(OK).send("Process deactivation files is disabled.");
        }
      } else {
        if (entryData[0].promociones === "full") {
          fastify.log.info({
            message:
              "Processing full snapshot file: Processing of full snapshots is enabled",
            traceHeaders,
          });
        }
        const jarvisPromotions = await buildAll(
          fastify,
          entryData,
          traceHeaders
        );

        logAll(
          fastify,
          jarvisPromotions.rejected.map((rejectedPromotion) => ({
            ...rejectedPromotion,
            level: rejectedPromotion.message.includes(invalidPromotionBase)
              ? "warn"
              : "error",
            traceHeaders,
          }))
        );
        jarvisPromotions.fullfilled.forEach((promotion) => {
          delete promotion.discountList;
          if (
            !isEnabled(VALIDATE_PROMOTION_TEMPLATE) ||
            (isEnabled(VALIDATE_PROMOTION_TEMPLATE) &&
              validateTemplate(promotion))
          ) {
            fastify.log.info({
              message: "Promotion parsed: " + promotion,
              traceHeaders,
            });
            if (publish === true) {
              publishPromotion(traceHeaders, [promotion]);
            }
            reply.code(OK).send(jarvisPromotions.fullfilled);
          } else {
            fastify.log.info({
              message: "Promotion rejected: " + promotion,
              traceHeaders,
            });
            reply.code(UNPROCESSABLE_ENTITY).send(jarvisPromotions.fullfilled);
          }
        });

        if (
          jarvisPromotions.rejected.length > 0 &&
          jarvisPromotions.fullfilled.length === 0
        ) {
          reply.code(UNPROCESSABLE_ENTITY).send(jarvisPromotions.rejected);
        }
      }
    } catch (exception) {
      reply.code(INTERNAL_SERVER_ERROR).send(exception.message);
    }
  };

  fastify.get("/", parsePromotion);
  fastify.post("/", async (_req, reply) => parsePromotion(_req, reply, true));
};

const logAndNotify = async (fastify, rejectedPromotions, traceHeaders) => {
  if (rejectedPromotions.length > 0) {
    logAll(
      fastify,
      rejectedPromotions.map((rejectedPromotion) => ({
        ...rejectedPromotion,
        level: rejectedPromotion.message.includes(invalidPromotionBase)
          ? "warn"
          : "error",
        traceHeaders,
      }))
    );
    if (isEnabled(ENABLE_NOTIFICATION_PROCESSING)) {
      fastify.log.info({
        message: "Sending notifications for rejected promotions",
        traceHeaders,
      });
      processNotifications(fastify, rejectedPromotions, traceHeaders);
    }
  }
};

module.exports = parserEndpoint;
