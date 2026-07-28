import Taro from '@tarojs/taro';

const { describeTradeRequestError, getTradeApiBases, requestWithFallback } = require('../index/purchase-utils');

const TRADE_API_BASES = getTradeApiBases();

export async function requestTradeApi<T>(path: string, options: Record<string, unknown> = {}) {
  const result = await requestWithFallback(TRADE_API_BASES, (base: string) =>
    Taro.request<T>({
      ...options,
      url: `${base}${path}`
    })
  );

  if (result.statusCode < 200 || result.statusCode >= 300) {
    throw new Error(`request failed: ${result.statusCode}`);
  }

  return result;
}

export function tradeRequestErrorMessage(error: unknown) {
  return describeTradeRequestError(error);
}
