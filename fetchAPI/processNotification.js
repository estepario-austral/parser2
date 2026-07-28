const { POST } = require("./fetchApi");
const {
  resources: {
    exceptionMessages: {
      invalidPromotion: { base },
    },
  },
} = require("../constants");
const { callNotificationsEndpoint } = require("./processHelper");
const {
  NOTIFICATIONS_SERVICE_URL,
  NOTIFICATIONS_EMAIL,
  NOTIFICATIONS_TEMPLATE,
  NOTIFICATIONS_ACTION,
} = require("../config/notifications");

const SEPARATOR = " PanguiUserCode: ";

const buildPayload = (notifications, email, templateId, templateAction) => {
  const messages = notifications.map((notification) => {
    const subStrings = notification.message.split(SEPARATOR);
    const promotionCode =
      subStrings.length > 1
        ? `Pangui User Code: ${subStrings[1]}`
        : notification.promotionCode
        ? `Pangui Internal Code: ${notification.promotionCode}`
        : "Promotion Code Undefined";
    const errorMessage = notification.message.includes(base)
      ? notification.message
      : "Internal exception ocurred when processing promotion.";
    const result = {
      errorMessage: errorMessage,
      panguiUserCode: promotionCode,
    };
    return result;
  });
  const payload = {
    data: {
      notification: {
        action: templateAction,
        attributes: {
          to: {
            recipient: email,
          },
          template: {
            id: templateId,
          },
        },
        content: {
          promotions: messages,
        },
      },
    },
  };
  return payload;
};

const processNotifications = async (fastify, notifications, traceHeaders) => {
  const data = buildPayload(
    notifications,
    NOTIFICATIONS_EMAIL,
    NOTIFICATIONS_TEMPLATE,
    NOTIFICATIONS_ACTION
  );
  const NOTIFICATIONS_URL = `${NOTIFICATIONS_SERVICE_URL}/email`;
  return await callNotificationsEndpoint(
    POST,
    fastify,
    NOTIFICATIONS_URL,
    data,
    traceHeaders
  );
};

module.exports = { processNotifications };
