const itemExistsParser = require("./itemExistsParser");
const paymentCompliesParser = require("./paymentCompliesParser");
const minimumAmountParser = require("./minimumAmountParser");
const rangeAmountQuantityParser = require("./rangeAmountQuantityParser");
const customerSegmentParser = require("./customerSegmentParser");
const customerEventParser = require("./customerEventParser");
const forEveryItemParser = require("./forEveryItemParser");
const quantityToBuyParser = require("./quantityToBuyParser");
const storesParser = require("./storesParser");
const attributeNotExistsParser = require("./attributeNotExistsParser");

module.exports = {
  itemExistsParser,
  paymentCompliesParser,
  minimumAmountParser,
  rangeAmountQuantityParser,
  customerSegmentParser,
  customerEventParser,
  forEveryItemParser,
  quantityToBuyParser,
  storesParser,
  attributeNotExistsParser,
};
