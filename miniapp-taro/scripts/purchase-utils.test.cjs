const assert = require('assert');
const {
  buildPurchasePayload,
  getTradeApiBases,
  describeTradeRequestError,
  parseMoneyInput,
  requestWithFallback
} = require('../src/pages/index/purchase-utils');

assert.strictEqual(parseMoneyInput(' 1399.00 '), 1399);
assert.deepStrictEqual(getTradeApiBases(), ['http://127.0.0.1:8082', 'http://localhost:8082']);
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
