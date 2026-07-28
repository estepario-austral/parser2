const axios = require("axios");
const NodeCache = require("node-cache");
const qs = require("qs");
const { processAggregatorEvent } = require("./aggregatorHelper");
const { getCountryCommerceCode } = require("../utilities/parseAttributes");
const { ENVIRONMENT: parserEnv } = require("../config/general");
const {
  RPC_SKU_API_CLIENT_ID,
  RPC_SKU_API_CLIENT_SECRET,
} = require("../config/rpc");
const urlConfig = require("../constants/rpcUrls.json");

const ENVIRONMENT = ["sodimac", "falabella"].includes(parserEnv)
  ? "PROD"
  : "UAT";

const rpcCache = new NodeCache();

const getAuthBody = () => {
  return qs.stringify({
    grant_type: "client_credentials",
    "x-environment": ENVIRONMENT,
    client_id: RPC_SKU_API_CLIENT_ID,
    client_secret: RPC_SKU_API_CLIENT_SECRET,
  });
};

const getAuthToken = async (logger, authUrl, authBody) => {
  const authToken = rpcCache.get("rpc-auth");
  if (authToken) {
    logger.info({
      message: `Getting auth from cache`,
    });
    return authToken;
  }
  const accessToken = await axios.post(authUrl, authBody, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });
  const token = accessToken.data.access_token;
  rpcCache.set("rpc-auth", token, 3600);
  return token;
};

const getRPCApiHeaders = (shortSellerName) => {
  const codes = getCountryCommerceCode(shortSellerName);
  if (!codes) return null;
  const { commerce, countryCode } = codes;
  const headers = {
    "x-environment": ENVIRONMENT,
    "X-commerce": commerce,
    "X-country": countryCode,
    Authorization: "",
  };
  return headers;
};

const makeRpcApiCall = async (
  fastify,
  traceHeaders,
  variantInfo,
  shortSellerName = "FACL"
) => {
  const logger = fastify.log;
  let authBody;
  let authUrl;
  let url;

  const header = getRPCApiHeaders(shortSellerName);
  if (!header) return false;
  const { sellerSkuId } = variantInfo;
  authUrl = `${urlConfig[ENVIRONMENT].skuAuthHost}`;
  url = `${urlConfig[ENVIRONMENT].skuHost}/products/${sellerSkuId}?includePackaging=true`;
  authBody = getAuthBody();
  logger.info({
    url,
    message: `Making RPC SKU API call to check SKU ${sellerSkuId} exists`,
  });

  try {
    const accessToken = await getAuthToken(logger, authUrl, authBody);
    header.Authorization = `Bearer ${accessToken}`;
    const response = await axios.get(url, {
      headers: header,
    });
    logger.info({
      responseData: response.data,
      message: `RPC API Response for sku ${sellerSkuId}`,
    });
    if (response.data) {
      const ispublished = await processAggregatorEvent(
        logger,
        traceHeaders,
        response.data,
        shortSellerName
      );
      if (!ispublished) return false;
      return true;
    }
    return false;
  } catch (error) {
    const errorCode = error.response.status;
    logger.error({
      errors: JSON.stringify(error.response.data),
      errorCode,
      message: `Error in calling RPC API for sku ${sellerSkuId}`,
    });
    return false;
  }
};

module.exports = {
  makeRpcApiCall,
  getAuthBody,
  getRPCApiHeaders,
};
