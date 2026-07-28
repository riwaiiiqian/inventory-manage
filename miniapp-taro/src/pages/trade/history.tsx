import { useEffect, useState } from 'react';
import { Button, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { requestTradeApi, tradeRequestErrorMessage } from './trade-api';
import './trade.scss';

type PurchaseRecord = {
  orderNo: string;
  productName: string;
  productModel?: string;
  supplierName: string;
  quantity: number;
  unitCost: number;
  totalAmount: number;
  note?: string;
  createdAt?: string;
};

type PurchasePage = {
  page: number;
  size: number;
  total: number;
  totalPages: number;
  items: PurchaseRecord[];
};

function formatMoney(value: number) {
  return `¥${Number(value || 0).toFixed(2)}`;
}

function formatDateTime(value?: string) {
  return value ? value.replace('T', ' ').slice(0, 16) : '暂无时间';
}

export default function History() {
  const [records, setRecords] = useState<PurchaseRecord[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPage = async (targetPage: number, replace: boolean) => {
    setLoading(true);
    setError('');
    try {
      const result = await requestTradeApi<PurchasePage>(
        `/api/trade/purchases?page=${targetPage}&size=20`
      );
      const nextItems = Array.isArray(result.data.items) ? result.data.items : [];
      setRecords((current) => (replace ? nextItems : current.concat(nextItems)));
      setPage(result.data.page);
      setTotal(result.data.total);
      setTotalPages(result.data.totalPages);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPage(1, true);
  }, []);

  return (
    <View className="trade-page">
      <View className="trade-header">
        <Text className="trade-back" onClick={() => Taro.navigateBack()}>
          ‹
        </Text>
        <View className="trade-header-main">
          <Text className="trade-eyebrow">买卖模式</Text>
          <Text className="trade-title">采购记录</Text>
        </View>
        <Button className="small-action" onClick={() => Taro.navigateTo({ url: '/pages/trade/inventory' })}>
          看库存
        </Button>
      </View>

      <View className="history-summary">
        <Text>共 {total} 条采购记录</Text>
        <Text className="trade-section-meta">第 {page} / {totalPages || 1} 页</Text>
      </View>

      {error && <Text className="trade-error">{error}</Text>}

      <View className="history-list">
        {!loading && records.length === 0 && <Text className="empty-state">暂无采购记录</Text>}
        {records.map((record) => (
          <View className="history-card" key={record.orderNo}>
            <View className="history-card-head">
              <View>
                <Text className="history-title">
                  {record.productName} {record.productModel || ''}
                </Text>
                <Text className="history-order">
                  {record.orderNo} · {formatDateTime(record.createdAt)}
                </Text>
              </View>
              <Text className="history-amount">{formatMoney(record.totalAmount)}</Text>
            </View>
            <View className="history-grid">
              <Text>数量 {record.quantity}</Text>
              <Text>单价 {formatMoney(record.unitCost)}</Text>
              <Text>供应商 {record.supplierName || '默认供应商'}</Text>
            </View>
            {record.note && <Text className="history-note">{record.note}</Text>}
          </View>
        ))}
      </View>

      {page < totalPages && (
        <Button
          className="load-more"
          loading={loading}
          disabled={loading}
          onClick={() => void loadPage(page + 1, false)}
        >
          加载更多
        </Button>
      )}
    </View>
  );
}
