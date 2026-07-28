function parseMoneyInput(value) {
  const amount = Number(String(value || '').trim());
  return Number.isFinite(amount) ? amount : NaN;
}

function parseQuantityInput(value) {
  const quantity = Number(String(value || '').trim());
  return Number.isInteger(quantity) ? quantity : NaN;
}

function getTradeApiBases(configuredBase) {
  const configuredBases = String(configuredBase || '')
    .split(',')
    .map((base) => base.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const fallbackBases = ['http://127.0.0.1:8082', 'http://localhost:8082'];

  return Array.from(new Set(configuredBases.concat(fallbackBases)));
}

function describeTradeRequestError(error) {
  const rawMessage =
    error && typeof error === 'object' && 'errMsg' in error
      ? String(error.errMsg || '')
      : error instanceof Error
        ? error.message
        : String(error || '');
  const message = rawMessage.trim();

  if (/domain|url not in domain list/i.test(message)) {
    return '入库失败：微信开发者工具需开启不校验合法域名';
  }

  if (/timeout/i.test(message)) {
    return '入库失败：请求超时，检查后端 8082';
  }

  if (/request:fail|failed to fetch|connection refused|econnrefused/i.test(message)) {
    return '入库失败：后端 8082 没连上';
  }

  if (message) {
    return `入库失败：${message.slice(0, 36)}`;
  }

  return '入库失败，请检查后端 8082';
}

async function requestWithFallback(apiBases, request) {
  let lastError;

  for (const base of apiBases) {
    try {
      return await request(base);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('No trade API base is available');
}

function buildPurchasePayload(form) {
  const quantity = parseQuantityInput(form.quantity);
  const unitCost = parseMoneyInput(form.unitCost);

  return {
    productId: form.productId,
    productName: String(form.productName || '').trim(),
    productModel: String(form.productModel || '').trim(),
    supplierName: String(form.supplierName || '').trim(),
    quantity,
    unitCost,
    note: String(form.note || '').trim()
  };
}

function getRecentRecordIcon(record) {
  if (record && record.empty) {
    return '记';
  }
  if (record && record.type === '销售出库') {
    return '出';
  }
  if (record && record.type === '采购入库') {
    return '入';
  }
  return '记';
}

function findLatestPurchaseForProduct(records, productId) {
  return records
    .filter((record) => record && record.productId === productId)
    .slice()
    .sort((left, right) => {
      const leftTime = left.createdAt ? Date.parse(left.createdAt) : 0;
      const rightTime = right.createdAt ? Date.parse(right.createdAt) : 0;
      return rightTime - leftTime;
    })[0];
}

function getTradeHistoryUrl() {
  return '/pages/trade/history';
}

module.exports = {
  buildPurchasePayload,
  describeTradeRequestError,
  findLatestPurchaseForProduct,
  getTradeApiBases,
  getRecentRecordIcon,
  getTradeHistoryUrl,
  parseMoneyInput,
  parseQuantityInput,
  requestWithFallback
};
