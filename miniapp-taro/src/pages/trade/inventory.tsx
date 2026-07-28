import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { requestTradeApi, tradeRequestErrorMessage } from './trade-api';
import './trade.scss';

type ProductSnapshot = {
  id: string;
  name: string;
  model?: string;
  stock: number;
  warningStock: number;
  costPrice: number;
  latestInboundAt?: string;
};

type StockRecord = {
  type: string;
  productName: string;
  productModel?: string;
  beforeQuantity: number;
  changeQuantity: number;
  afterQuantity: number;
  sourceOrderNo: string;
  createdAt?: string;
};

function formatMoney(value: number) {
  return `¥${Number(value || 0).toFixed(2)}`;
}

function formatDateTime(value?: string) {
  if (!value) {
    return '暂无时间';
  }
  return value.replace('T', ' ').slice(0, 16);
}

export default function Inventory() {
  const [products, setProducts] = useState<ProductSnapshot[]>([]);
  const [stockRecords, setStockRecords] = useState<StockRecord[]>([]);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    setLoading(true);
    setError('');
    try {
      const [productResult, stockResult] = await Promise.all([
        requestTradeApi<ProductSnapshot[]>('/api/trade/products'),
        requestTradeApi<StockRecord[]>('/api/trade/stock-records')
      ]);
      setProducts(Array.isArray(productResult.data) ? productResult.data : []);
      setStockRecords(Array.isArray(stockResult.data) ? stockResult.data.slice(0, 8) : []);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInventory();
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    if (!normalizedKeyword) {
      return products;
    }
    return products.filter((product) =>
      `${product.name} ${product.model || ''}`.toLowerCase().includes(normalizedKeyword)
    );
  }, [keyword, products]);

  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const inventoryValue = products.reduce((sum, product) => sum + product.stock * product.costPrice, 0);
  const lowStockCount = products.filter((product) => product.stock <= product.warningStock).length;

  return (
    <View className="trade-page">
      <View className="trade-header">
        <Text className="trade-back" onClick={() => Taro.navigateBack()}>
          ‹
        </Text>
        <View className="trade-header-main">
          <Text className="trade-eyebrow">买卖模式</Text>
          <Text className="trade-title">库存</Text>
        </View>
        <Button className="small-action" onClick={() => Taro.navigateTo({ url: '/pages/trade/history' })}>
          采购记录
        </Button>
      </View>

      <View className="summary-grid">
        <View className="summary-card">
          <Text className="summary-value">{totalStock}</Text>
          <Text className="summary-label">总库存</Text>
        </View>
        <View className="summary-card">
          <Text className="summary-value">{formatMoney(inventoryValue)}</Text>
          <Text className="summary-label">库存金额</Text>
        </View>
        <View className="summary-card warning">
          <Text className="summary-value">{lowStockCount}</Text>
          <Text className="summary-label">低库存</Text>
        </View>
      </View>

      <View className="trade-search">
        <Text className="trade-search-icon">⌕</Text>
        <Input
          className="trade-search-input"
          placeholder="搜索商品或型号"
          value={keyword}
          onInput={(event) => setKeyword(event.detail.value)}
        />
      </View>

      {error && <Text className="trade-error">{error}</Text>}

      <View className="trade-section-head">
        <Text>商品库存</Text>
        <Text className="trade-section-meta">{loading ? '加载中' : `${filteredProducts.length} 个商品`}</Text>
      </View>

      <View className="product-list">
        {!loading && filteredProducts.length === 0 && <Text className="empty-state">暂无匹配商品</Text>}
        {filteredProducts.map((product) => {
          const isLowStock = product.stock <= product.warningStock;
          return (
            <View className="product-card" key={product.id}>
              <View className="product-mark">{product.name.slice(0, 1)}</View>
              <View className="product-main">
                <Text className="product-name">{product.name}</Text>
                <Text className="product-model">{product.model || '未填写型号'}</Text>
                <Text className="product-time">最近入库 {formatDateTime(product.latestInboundAt)}</Text>
              </View>
              <View className="product-values">
                <Text className={isLowStock ? 'product-stock low' : 'product-stock'}>
                  {product.stock} 件
                </Text>
                <Text className="product-price">{formatMoney(product.costPrice)}</Text>
                <Text className="product-total">{formatMoney(product.stock * product.costPrice)}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View className="trade-section-head">
        <Text>库存流水</Text>
        <Text className="trade-section-meta">最近 8 条</Text>
      </View>
      <View className="movement-list">
        {stockRecords.length === 0 && <Text className="empty-state">暂无库存流水</Text>}
        {stockRecords.map((record, index) => (
          <View className="movement-row" key={`${record.sourceOrderNo}-${index}`}>
            <View className="movement-mark">入</View>
            <View className="movement-main">
              <Text className="movement-title">
                {record.productName} {record.productModel || ''}
              </Text>
              <Text className="movement-desc">
                {record.sourceOrderNo} · {formatDateTime(record.createdAt)}
              </Text>
            </View>
            <View className="movement-values">
              <Text className="movement-change">+{record.changeQuantity}</Text>
              <Text className="movement-after">结存 {record.afterQuantity}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
