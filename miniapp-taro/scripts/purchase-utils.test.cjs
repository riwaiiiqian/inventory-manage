const assert = require('assert');
const {
  buildPurchasePayload,
  getTradeApiBases,
  describeTradeRequestError,
  getRecentRecordIcon,
  findLatestPurchaseForProduct,
  getTradeHistoryUrl,
  parseMoneyInput,
  requestWithFallback
} = require('../src/pages/index/purchase-utils');

assert.strictEqual(parseMoneyInput(' 1399.00 '), 1399);
assert.deepStrictEqual(getTradeApiBases(), ['http://127.0.0.1:8082', 'http://localhost:8082']);
assert.strictEqual(getRecentRecordIcon({ type: '采购入库' }), '入');
assert.strictEqual(getRecentRecordIcon({ type: '销售出库' }), '出');
assert.strictEqual(getRecentRecordIcon({ empty: true }), '记');
assert.strictEqual(
  findLatestPurchaseForProduct(
    [
      { orderNo: 'PO-OLD', productId: 'p-headset', createdAt: '2026-07-27T10:00:00' },
      { orderNo: 'PO-NEW', productId: 'p-headset', createdAt: '2026-07-28T10:00:00' },
      { orderNo: 'PO-OTHER', productId: 'p-keyboard', createdAt: '2026-07-29T10:00:00' }
    ],
    'p-headset'
  ).orderNo,
  'PO-NEW'
);
assert.strictEqual(findLatestPurchaseForProduct([], 'p-missing'), undefined);
assert.strictEqual(getTradeHistoryUrl(), '/pages/trade/history');
assert.ok(
  describeTradeRequestError({ errMsg: 'request:fail url not in domain list' }).includes('域名'),
  'should explain domain-list failures'
);

const payload = buildPurchasePayload({
  productName: '蓝牙耳机',
  productModel: 'BH-2026',
  supplierName: '默认供应商',
  quantity: '7',
  unitCost: '200',
  note: 'first inbound',
  productId: 'p-blue-headset-bh-2026'
});

assert.strictEqual(payload.unitCost, 200);
assert.strictEqual(payload.quantity, 7);
assert.strictEqual(payload.productModel, 'BH-2026');
assert.strictEqual(payload.productId, 'p-blue-headset-bh-2026');

(async () => {
  const visitedBases = [];
  const result = await requestWithFallback(
    ['http://127.0.0.1:8082', 'http://localhost:8082'],
    async (base) => {
      visitedBases.push(base);
      if (base.includes('127.0.0.1')) {
        throw { errMsg: 'request:fail connect refused' };
      }
      return 'ok';
    }
  );

  assert.strictEqual(result, 'ok');
  assert.deepStrictEqual(visitedBases, ['http://127.0.0.1:8082', 'http://localhost:8082']);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
