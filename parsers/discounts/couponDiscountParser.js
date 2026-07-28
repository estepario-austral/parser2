const { getEqualToRule } = require("../helpers/rulesParser");
const { format } = require("../../utilities/stringUtil");
const {
  headers: { COUPON_HEADER },
  offers: { COUPON_DISCOUNT_OFFER_VALUE },
  keys: { OFFER_TYPE_KEY, COUPON_CODE_KEY },
  values: {
    coupons: { BASE_FORMAT },
  },
} = require("../../constants");

const SEPARATOR = ":::";

const isThisDiscount = ({ header, details }) =>
  header.ACCCODE === COUPON_HEADER &&
  details[0].couponInfo.CUPCODE &&
  details[0].couponInfo.CUPTEXTO;

const getOfferType = ({ details }) => [
  getEqualToRule(OFFER_TYPE_KEY, COUPON_DISCOUNT_OFFER_VALUE),
  getEqualToRule(
    COUPON_CODE_KEY,
    format(
      BASE_FORMAT,
      `${details[0].couponInfo.CUPCODE}${SEPARATOR}${details[0].couponInfo.CUPTEXTO}`
    )
  ),
];

module.exports = {
  getOfferType,
  isThisDiscount,
};
