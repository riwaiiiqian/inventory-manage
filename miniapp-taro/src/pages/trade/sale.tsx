import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Picker, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { requestTradeApi, tradeRequestErrorMessage } from './trade-api';
import './trade.scss';

type ProductSnapshot = {
  id: string;
  name: string;
  model?: string;
  stock: number;
  costPrice: number;
  salePrice: number;
};

function parseNumber(value: string) {
  const parsed = Number(String(value || '').trim());
  return Number.isFinite(parsed) ? parsed : NaN;
}

function formatMoney(value: number) {
  return `¥${Number(value || 0).toFixed(2)}`;
}

export default function Sale() {
  const [products, setProducts] = useState<ProductSnapshot[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedProduct = products[selectedIndex];
  const productOptions = products.map(
    (product) => `${product.name} ${product.model || ''} · 库存 ${product.stock} 件`
  );

  const saleTotal = useMemo(() => {
    const parsedQuantity = parseNumber(quantity);
    const parsedUnitPrice = parseNumber(unitPrice);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0 || !Number.isFinite(parsedUnitPrice)) {
      return 0;
    }
    return parsedQuantity * parsedUnitPrice;
  }, [quantity, unitPrice]);

  const loadProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await requestTradeApi<ProductSnapshot[]>('/api/trade/products');
      const nextProducts = Array.isArray(result.data) ? result.data.filter((product) => product.stock > 0) : [];
      setProducts(nextProducts);
      if (nextProducts.length > 0) {
        setUnitPrice(String(nextProducts[0].salePrice || nextProducts[0].costPrice || ''));
      }
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const submitSale = async () => {
    const parsedQuantity = parseNumber(quantity);
    const parsedUnitPrice = parseNumber(unitPrice);

    if (!selectedProduct) {
      Taro.showToast({ title: '暂无可销售库存', icon: 'none' });
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      Taro.showToast({ title: '销售数量要大于 0', icon: 'none' });
      return;
    }
    if (parsedQuantity > selectedProduct.stock) {
      Taro.showToast({ title: '销售数量超过当前库存', icon: 'none' });
      return;
    }
    if (!Number.isFinite(parsedUnitPrice) || parsedUnitPrice <= 0) {
      Taro.showToast({ title: '销售单价要大于 0', icon: 'none' });
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await requestTradeApi('/api/trade/sales', {
        method: 'POST',
        header: {
          'content-type': 'application/json'
        },
        data: {
          productId: selectedProduct.id,
          quantity: parsedQuantity,
          unitPrice: parsedUnitPrice,
          customerName: customerName.trim(),
          note: note.trim()
        }
      });
      Taro.showToast({ title: '销售出库成功', icon: 'success' });
      setTimeout(() => {
        void Taro.navigateBack();
      }, 500);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="trade-page">
      <View className="trade-header">
        <Text className="trade-back" onClick={() => Taro.navigateBack()}>
          ‹
        </Text>
        <View className="trade-header-main">
          <Text className="trade-eyebrow">买卖模式</Text>
          <Text className="trade-title">销售出库</Text>
        </View>
        <Text className="sale-order-mark">OUT</Text>
      </View>

      {error && <Text className="trade-error">{error}</Text>}

      <View className="sale-form">
        <View className="sale-field">
          <Text className="sale-label">出库物品</Text>
          {loading ? (
            <Text className="sale-placeholder">正在加载库存...</Text>
          ) : products.length === 0 ? (
            <Text className="sale-placeholder">暂无可出库物品</Text>
          ) : (
            <Picker
              mode="selector"
              range={productOptions}
              value={selectedIndex}
              onChange={(event) => {
                const nextIndex = Number(event.detail.value);
                setSelectedIndex(nextIndex);
                const nextProduct = products[nextIndex];
                setUnitPrice(String(nextProduct.salePrice || nextProduct.costPrice || ''));
              }}
            >
              <View className="sale-picker">
                <Text>{productOptions[selectedIndex]}</Text>
                <Text className="sale-picker-arrow">⌄</Text>
              </View>
            </Picker>
          )}
        </View>

        <View className="sale-row">
          <View className="sale-field">
            <Text className="sale-label">销售数量</Text>
            <Input
              className="sale-input"
              type="number"
              value={quantity}
              onInput={(event) => setQuantity(event.detail.value)}
            />
            {selectedProduct && <Text className="sale-hint">当前库存 {selectedProduct.stock} 件</Text>}
          </View>
          <View className="sale-field">
            <Text className="sale-label">销售单价</Text>
            <Input
              className="sale-input"
              type="digit"
              placeholder="例如 199"
              value={unitPrice}
              onInput={(event) => setUnitPrice(event.detail.value)}
            />
            {selectedProduct && (
              <Text className="sale-hint">成本价 {formatMoney(selectedProduct.costPrice)}</Text>
            )}
          </View>
        </View>

        <View className="sale-field">
          <Text className="sale-label">客户 / 渠道</Text>
          <Input
            className="sale-input"
            placeholder="可不填"
            value={customerName}
            onInput={(event) => setCustomerName(event.detail.value)}
          />
        </View>

        <View className="sale-field">
          <Text className="sale-label">备注</Text>
          <Input
            className="sale-input"
            placeholder="例如平台、订单号、买家备注"
            value={note}
            onInput={(event) => setNote(event.detail.value)}
          />
        </View>
      </View>

      <View className="sale-total-card">
        <Text>本次销售金额</Text>
        <Text className="sale-total">{formatMoney(saleTotal)}</Text>
      </View>

      <Button
        className="sale-submit"
        loading={submitting}
        disabled={submitting || loading || !selectedProduct}
        onClick={submitSale}
      >
        确认销售出库
      </Button>
    </View>
  );
}
