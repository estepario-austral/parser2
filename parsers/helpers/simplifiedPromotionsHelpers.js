const simplifiedPromotionsHelpers = (pangui) => {
  const {
    PRM_PROMOCION,
    PRM_HORARIO,
    PRM_REGLA,
    PRM_CONDICION,
    PRM_LISTCOND,
    PRM_RECARGA,
    PRM_RECARGA_DATOS,
    PRM_ARTBEN,
    PRM_LISTA_VAL,
    PRM_LISTA_DET,
  } = pangui;

  const getPRMMetaInfo = () => {
    const { operacion, promociones, secuencia, usuario } = PRM_RECARGA.attr;
    return {
      operacion,
      promociones,
      secuencia,
      usuario,
    };
  };

  const getPRMRecargaDatos = () =>
    Array.isArray(PRM_RECARGA_DATOS.PROMOCIONES.r)
      ? PRM_RECARGA_DATOS.PROMOCIONES.r.map(({ attr }) => attr.cod)
      : [PRM_RECARGA_DATOS.PROMOCIONES.r.attr.cod];

  const isMultiplePromotion = () => Array.isArray(PRM_PROMOCION.r);

  const getPRMPromotions = () =>
    isMultiplePromotion()
      ? PRM_PROMOCION.r.map((prmPromotion) => prmPromotion.attr)
      : [PRM_PROMOCION.r.attr];

  const getPRMHPromotions = () => {
    return PRM_HORARIO.r
      ? Array.isArray(PRM_HORARIO.r) && PRM_HORARIO != ""
        ? PRM_HORARIO.r.map((prmPromotion) => prmPromotion.attr)
        : [PRM_HORARIO.r.attr]
      : [];
  };

  const getPRMRules = () => PRM_REGLA.r.map((rule) => rule.attr);

  const getPRMListConditions = () =>
    PRM_LISTCOND && PRM_LISTCOND.r
      ? Array.isArray(PRM_LISTCOND.r)
        ? PRM_LISTCOND.r.map((condition) => condition.attr)
        : [PRM_LISTCOND.r.attr]
      : [];

  const getPRMConditions = () =>
    PRM_CONDICION.r.map((condition) => condition.attr);

  const filter = (dataArray, checkFn) =>
    dataArray.reduce(
      (result, data) => (checkFn(data) ? [...result, data] : [...result]),
      []
    );

  const getPromotionHeaders = (prmPromotion) =>
    filter(getPRMRules(), (rule) => rule.PRMCODE === prmPromotion.PRMCODE);

  const getDetailsOfHeader = (header) =>
    filter(
      getPRMConditions(),
      (condition) =>
        condition.PRMCODE === header.PRMCODE &&
        condition.REGCORR === header.REGCORR
    );

  const getConditionsOfDetail = (detail) =>
    filter(
      getPRMListConditions(),
      (listCondition) =>
        listCondition.PRMCODE === detail.PRMCODE &&
        listCondition.REGCORR === detail.REGCORR &&
        listCondition.CONDCORR === detail.CONDCORR
    );

  const getCouponInfo = (detail) => {
    if (Array.isArray(PRM_ARTBEN.r)) {
      const couponInfo = PRM_ARTBEN.r.find(
        ({ attr }) => attr.CUPCODE === detail.CONDVALOR
      );
      return couponInfo ? couponInfo.attr : {};
    }
    return PRM_ARTBEN.r.attr.CUPCODE === detail.CONDVALOR
      ? PRM_ARTBEN.r.attr
      : {};
  };

  const getDiscountListInfo = (detail) => {
    if (Array.isArray(PRM_LISTA_VAL.r)) {
      const discountListInfo = PRM_LISTA_VAL.r.find(
        ({ attr }) => attr.LISCORR === detail.CONDVALOR
      );
      return discountListInfo ? discountListInfo.attr : {};
    }
    return PRM_LISTA_VAL.r.attr.LISCORR === detail.CONDVALOR
      ? PRM_LISTA_VAL.r.attr
      : {};
  };

  const getDiscountListMappings = () => {
    return PRM_LISTA_DET.r
      ? Array.isArray(PRM_LISTA_DET.r)
        ? PRM_LISTA_DET.r.map((mapping) => mapping.attr)
        : [PRM_LISTA_DET.r.attr]
      : [];
  };

  return {
    getPRMMetaInfo,
    isMultiplePromotion,
    getPRMPromotions,
    getPRMHPromotions,
    getPromotionHeaders,
    getDetailsOfHeader,
    getConditionsOfDetail,
    getCouponInfo,
    getDiscountListInfo,
    getDiscountListMappings,
    getPRMRecargaDatos,
  };
};

module.exports = simplifiedPromotionsHelpers;
