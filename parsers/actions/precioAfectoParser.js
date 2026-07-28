const {
  variables: { PRECIO_AFECTO },
  keys: { PRICE_TYPE },
  values: {
    valueMappings: { precio_afecto },
    panguiPrecioAfecto: { SRX },
  },
} = require("../../constants");

const { getEqualToRule } = require("../helpers/rulesParser");

const getPrecioAfecto = ({ details }) => {
  const precioAfectoElement = details.filter(
    (element) =>
      element.CONDVARIAB === PRECIO_AFECTO && element.CONDVALOR !== SRX
  );
  return precioAfectoElement.length === 1
    ? [
        getEqualToRule(
          PRICE_TYPE,
          precio_afecto[precioAfectoElement[0].CONDVALOR]
        ),
      ]
    : [];
};

const getActionRules = (benefits) => getPrecioAfecto(benefits);

module.exports = {
  getActionRules,
};
