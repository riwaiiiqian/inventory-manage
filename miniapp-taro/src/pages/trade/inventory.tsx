import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { requestTradeApi, tradeRequestErrorMessage } from './trade-api';
import './trade.scss';

const { findLatestPurchaseForProduct, getTradeHistoryUrl } = require('../index/purchase-utils');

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
  reason?: string;
  createdAt?: string;
};

type PurchaseRecord = {
  orderNo: string;
  productId: string;
  productName: string;
  productModel?: string;
  supplierName: string;
  quantity: number;
  unitCost: number;
  note?: string;
  createdAt?: string;
};

type PurchasePage = {
  items: PurchaseRecord[];
};

type DetailForm = {
  productName: string;
  productModel: string;
  quantity: string;
  unitAmount: string;
  partnerName: string;
  note: string;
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
  const [purchaseRecords, setPurchaseRecords] = useState<PurchaseRecord[]>([]);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductSnapshot | null>(null);
  const [adjustmentDelta, setAdjustmentDelta] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseRecord | null>(null);
  const [detailForm, setDetailForm] = useState<DetailForm>({
    productName: '',
    productModel: '',
    quantity: '1',
    unitAmount: '',
    partnerName: '',
    note: ''
  });
  const [savingDetails, setSavingDetails] = useState(false);

  const loadInventory = async () => {
    setLoading(true);
    setError('');
    try {
      const [productResult, stockResult, purchaseResult] = await Promise.all([
        requestTradeApi<ProductSnapshot[]>('/api/trade/products'),
        requestTradeApi<StockRecord[]>('/api/trade/stock-records'),
        requestTradeApi<PurchasePage>('/api/trade/purchases?page=1&size=100')
      ]);
      setProducts(Array.isArray(productResult.data) ? productResult.data : []);
      setStockRecords(Array.isArray(stockResult.data) ? stockResult.data.slice(0, 8) : []);
      setPurchaseRecords(Array.isArray(purchaseResult.data.items) ? purchaseResult.data.items : []);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInventory();
  }, []);

  const updateDetailForm = (field: keyof DetailForm, value: string) => {
    setDetailForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const openProductEditor = (product: ProductSnapshot) => {
    const purchase = findLatestPurchaseForProduct(purchaseRecords, product.id) as PurchaseRecord | undefined;
    if (!purchase) {
      Taro.showToast({ title: '找不到这件物品的入库记录', icon: 'none' });
      return;
    }

    setEditingPurchase(purchase);
    setDetailForm({
      productName: purchase.productName || product.name,
      productModel: purchase.productModel || product.model || '',
      quantity: String(purchase.quantity || 1),
      unitAmount: String(purchase.unitCost ?? product.costPrice ?? ''),
      partnerName: purchase.supplierName || '',
      note: purchase.note || ''
    });
  };

  const closeProductEditor = () => {
    if (!savingDetails) {
      setEditingPurchase(null);
    }
  };

  const submitProductDetails = async () => {
    if (!editingPurchase) {
      return;
    }

    const productName = detailForm.productName.trim();
    const quantity = Number(detailForm.quantity.trim());
    const unitAmount = Number(detailForm.unitAmount.trim());
    if (!productName) {
      Taro.showToast({ title: '请填写物品名称', icon: 'none' });
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      Taro.showToast({ title: '数量要大于 0', icon: 'none' });
      return;
    }
    if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
      Taro.showToast({ title: '购买单价要大于 0', icon: 'none' });
      return;
    }

    setSavingDetails(true);
    setError('');
    try {
      await requestTradeApi(`/api/trade/purchases/${editingPurchase.orderNo}`, {
        method: 'PUT',
        header: {
          'content-type': 'application/json'
        },
        data: {
          productName,
          productModel: detailForm.productModel.trim(),
          quantity,
          unitAmount,
          partnerName: detailForm.partnerName.trim(),
          note: detailForm.note.trim()
        }
      });
      setEditingPurchase(null);
      await loadInventory();
      Taro.showToast({ title: '物品信息已更新', icon: 'success' });
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setSavingDetails(false);
    }
  };

  const openStockAdjustment = (product: ProductSnapshot) => {
    setAdjustingProduct(product);
    setAdjustmentDelta('');
    setAdjustmentReason('');
  };

  const closeStockAdjustment = () => {
    if (!adjusting) {
      setAdjustingProduct(null);
    }
  };

  const submitStockAdjustment = async () => {
    if (!adjustingProduct) {
      return;
    }

    const delta = Number(adjustmentDelta.trim());
    if (!Number.isInteger(delta) || delta === 0) {
      Taro.showToast({ title: '调整数量不能为 0', icon: 'none' });
      return;
    }
    if (adjustingProduct.stock + delta < 0) {
      Taro.showToast({ title: '调整后库存不能小于 0', icon: 'none' });
      return;
    }
    if (!adjustmentReason.trim()) {
      Taro.showToast({ title: '请填写调整原因', icon: 'none' });
      return;
    }

    setAdjusting(true);
    try {
      await requestTradeApi('/api/trade/stock-adjustments', {
        method: 'POST',
        header: {
          'content-type': 'application/json'
        },
        data: {
          productId: adjustingProduct.id,
          quantityDelta: delta,
          reason: adjustmentReason.trim()
        }
      });
      setAdjustingProduct(null);
      Taro.showToast({ title: '库存调整成功', icon: 'success' });
      void loadInventory();
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setAdjusting(false);
    }
  };

  const movementLabel = (type: string) => {
    if (type === 'SALE_OUT') {
      return '出';
    }
    if (type === 'STOCK_ADJUST') {
      return '调';
    }
    return '入';
  };

  const movementClassName = (type: string, changeQuantity: number) => {
    if (type === 'SALE_OUT' || changeQuantity < 0) {
      return 'movement-mark outbound';
    }
    if (type === 'STOCK_ADJUST') {
      return 'movement-mark adjust';
    }
    return 'movement-mark';
  };

  const formatChange = (changeQuantity: number) => (changeQuantity > 0 ? `+${changeQuantity}` : String(changeQuantity));

  const openMovementHistory = () => {
    void Taro.navigateTo({ url: getTradeHistoryUrl() });
  };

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
          placeholder="搜索物品或型号"
          value={keyword}
          onInput={(event) => setKeyword(event.detail.value)}
        />
      </View>

      {error && <Text className="trade-error">{error}</Text>}

      <View className="trade-section-head">
        <Text>物品库存</Text>
        <Text className="trade-section-meta">{loading ? '加载中' : `${filteredProducts.length} 件物品`}</Text>
      </View>

      <View className="product-list">
        {!loading && filteredProducts.length === 0 && <Text className="empty-state">暂无匹配物品</Text>}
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
              <View className="product-actions">
                <Button className="product-edit" onClick={() => openProductEditor(product)}>
                  编辑
                </Button>
                <Button className="product-manage" onClick={() => openStockAdjustment(product)}>
                  调整
                </Button>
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
          <View
            className="movement-row clickable"
            key={`${record.sourceOrderNo}-${index}`}
            onClick={openMovementHistory}
          >
            <View className={movementClassName(record.type, record.changeQuantity)}>
              {movementLabel(record.type)}
            </View>
            <View className="movement-main">
              <Text className="movement-title">
                {record.productName} {record.productModel || ''}
              </Text>
              <Text className="movement-desc">
                {record.sourceOrderNo} · {record.reason || formatDateTime(record.createdAt)}
              </Text>
            </View>
            <View className="movement-values">
              <Text className={record.changeQuantity < 0 ? 'movement-change outbound' : 'movement-change'}>
                {formatChange(record.changeQuantity)}
              </Text>
              <Text className="movement-after">结存 {record.afterQuantity}</Text>
            </View>
          </View>
        ))}
      </View>

      {editingPurchase && (
        <View className="sheet-mask">
          <View className="purchase-sheet">
            <View className="sheet-head">
              <View>
                <Text className="sheet-eyebrow">买卖模式</Text>
                <Text className="sheet-title">编辑物品信息</Text>
              </View>
              <Button className="sheet-close" onClick={closeProductEditor}>
                ×
              </Button>
            </View>

            <View className="form-grid">
              <View className="field">
                <Text className="field-label">物品名称</Text>
                <Input
                  className="field-input"
                  value={detailForm.productName}
                  onInput={(event) => updateDetailForm('productName', event.detail.value)}
                />
              </View>

              <View className="field">
                <Text className="field-label">型号</Text>
                <Input
                  className="field-input"
                  value={detailForm.productModel}
                  onInput={(event) => updateDetailForm('productModel', event.detail.value)}
                />
              </View>

              <View className="field">
                <Text className="field-label">供应方</Text>
                <Input
                  className="field-input"
                  value={detailForm.partnerName}
                  onInput={(event) => updateDetailForm('partnerName', event.detail.value)}
                />
              </View>

              <View className="field compact">
                <Text className="field-label">数量</Text>
                <Input
                  className="field-input"
                  type="number"
                  value={detailForm.quantity}
                  onInput={(event) => updateDetailForm('quantity', event.detail.value)}
                />
              </View>

              <View className="field compact">
                <Text className="field-label">购买单价</Text>
                <Input
                  className="field-input"
                  type="digit"
                  value={detailForm.unitAmount}
                  onInput={(event) => updateDetailForm('unitAmount', event.detail.value)}
                />
              </View>

              <View className="field full">
                <Text className="field-label">备注</Text>
                <Input
                  className="field-input"
                  value={detailForm.note}
                  onInput={(event) => updateDetailForm('note', event.detail.value)}
                />
              </View>
            </View>

            <View className="purchase-summary">
              <Text>本次购买金额</Text>
              <Text className="summary-amount">
                ¥{((Number(detailForm.quantity) || 0) * (Number(detailForm.unitAmount) || 0)).toFixed(2)}
              </Text>
            </View>

            <View className="sheet-actions">
              <Button className="ghost-button" onClick={closeProductEditor}>
                取消
              </Button>
              <Button className="primary-button" loading={savingDetails} onClick={submitProductDetails}>
                保存信息
              </Button>
            </View>
          </View>
        </View>
      )}

      {adjustingProduct && (
        <View className="adjustment-mask">
          <View className="adjustment-sheet">
            <View className="adjustment-head">
              <View>
                <Text className="adjustment-eyebrow">库存管理</Text>
                <Text className="adjustment-title">调整库存</Text>
              </View>
              <Button className="adjustment-close" onClick={closeStockAdjustment}>
                ×
              </Button>
            </View>

            <Text className="adjustment-product">
              {adjustingProduct.name} {adjustingProduct.model || ''}
            </Text>
            <Text className="adjustment-current">当前库存 {adjustingProduct.stock} 件</Text>

            <View className="sale-field adjustment-field">
              <Text className="sale-label">调整数量</Text>
              <Input
                className="sale-input"
                type="text"
                placeholder="增加填正数，减少填负数"
                value={adjustmentDelta}
                onInput={(event) => setAdjustmentDelta(event.detail.value)}
              />
            </View>

            <View className="sale-field adjustment-field">
              <Text className="sale-label">调整原因</Text>
              <Input
                className="sale-input"
                placeholder="例如盘点修正、损坏报废"
                value={adjustmentReason}
                onInput={(event) => setAdjustmentReason(event.detail.value)}
              />
            </View>

            <View className="adjustment-actions">
              <Button className="adjustment-cancel" onClick={closeStockAdjustment}>
                取消
              </Button>
              <Button className="adjustment-submit" loading={adjusting} onClick={submitStockAdjustment}>
                确认调整
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
