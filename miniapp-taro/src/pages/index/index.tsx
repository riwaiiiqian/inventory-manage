import { useMemo, useState } from 'react';
import { View, Text, Button, Input } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import './index.scss';

const {
  buildPurchasePayload,
  describeTradeRequestError,
  getRecentRecordIcon,
  parseMoneyInput,
  parseQuantityInput
} = require('./purchase-utils');
import { requestTradeApi } from '../trade/trade-api';

type DashboardCard = {
  label: string;
  value: string;
  trend: string;
};

type RecentRecord = {
  title: string;
  type: string;
  amount: string;
  time: string;
  empty?: boolean;
};

type DashboardResponse = {
  cards?: DashboardCard[];
  recentRecords?: RecentRecord[];
};

type ProductSnapshot = {
  id: string;
  name: string;
  model?: string;
  stock: number;
  costPrice: number;
};

type PurchaseForm = {
  productName: string;
  productModel: string;
  supplierName: string;
  quantity: string;
  unitCost: string;
  note: string;
};

const defaultTradeCards: DashboardCard[] = [
  { label: '库存金额', value: '¥0', trend: '等待入库' },
  { label: '今日销售', value: '¥0', trend: '待接入' },
  { label: '总库存', value: '0', trend: '0 件物品' },
  { label: '采购记录', value: '0', trend: '已入库' }
];

const homeCards = [
  { label: '物品总数', value: '286', hint: '12 类' },
  { label: '家庭估值', value: '¥18,430', hint: '+3.5%' },
  { label: '快过期', value: '5', hint: '7 天内' }
];

const defaultRecords: RecentRecord[] = [
  { title: '暂无出入库记录', type: '先新增一条记录', amount: '去新增', time: '', empty: true }
];

const quickActions = ['采购入库', '销售出库', '新增家庭物品', '新增提醒'];

function isCancelError(error: unknown) {
  const errMsg =
    typeof error === 'object' && error !== null && 'errMsg' in error
      ? String((error as { errMsg?: unknown }).errMsg)
      : String(error ?? '');

  return errMsg.toLowerCase().includes('cancel');
}

function showReservedToast(title: string) {
  Taro.showToast({
    title: `${title}功能待接入`,
    icon: 'none',
    duration: 1600
  });
}

function initialPurchaseForm(): PurchaseForm {
  return {
    productName: '',
    productModel: '',
    supplierName: '',
    quantity: '1',
    unitCost: '',
    note: ''
  };
}

function productIdFromName(name: string, model: string, products: ProductSnapshot[]) {
  const trimmedName = name.trim();
  const trimmedModel = model.trim();
  const existingProduct = products.find(
    (product) => product.name.trim() === trimmedName && (product.model || '').trim() === trimmedModel
  );
  if (existingProduct) {
    return existingProduct.id;
  }

  const normalizedName = trimmedName
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '');
  const normalizedModel = trimmedModel
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '');

  if (normalizedName && normalizedModel) {
    return `p-${normalizedName}-${normalizedModel}`;
  }

  return normalizedName ? `p-${normalizedName}` : `p-${Date.now()}`;
}

export default function Index() {
  const [tradeCards, setTradeCards] = useState<DashboardCard[]>(defaultTradeCards);
  const [recentRecords, setRecentRecords] = useState<RecentRecord[]>(defaultRecords);
  const [products, setProducts] = useState<ProductSnapshot[]>([]);
  const [isPurchaseOpen, setIsPurchaseOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState<PurchaseForm>(initialPurchaseForm);

  const unitCost = useMemo(() => {
    const cost = parseMoneyInput(purchaseForm.unitCost);
    if (!Number.isFinite(cost)) {
      return 0;
    }
    return Math.max(cost, 0);
  }, [purchaseForm.unitCost]);

  const purchaseTotal = useMemo(() => {
    const quantity = parseQuantityInput(purchaseForm.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0 || unitCost <= 0) {
      return 0;
    }
    return quantity * unitCost;
  }, [purchaseForm.quantity, unitCost]);

  const loadTradeDashboard = async () => {
    try {
      const [dashboardResult, productResult] = await Promise.all([
        requestTradeApi<DashboardResponse>('/api/trade/dashboard', {
          method: 'GET'
        }),
        requestTradeApi<ProductSnapshot[]>('/api/trade/products', {
          method: 'GET'
        })
      ]);

      setTradeCards(dashboardResult.data.cards?.length ? dashboardResult.data.cards : defaultTradeCards);
      setRecentRecords(
        dashboardResult.data.recentRecords?.length ? dashboardResult.data.recentRecords : defaultRecords
      );

      setProducts(Array.isArray(productResult.data) ? productResult.data : []);
    } catch (error) {
      setTradeCards(defaultTradeCards);
      setRecentRecords(defaultRecords);
    }
  };

  useDidShow(() => {
    void loadTradeDashboard();
  });

  const updatePurchaseForm = (field: keyof PurchaseForm, value: string) => {
    setPurchaseForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const openPurchaseForm = () => {
    setPurchaseForm(initialPurchaseForm());
    setIsPurchaseOpen(true);
  };

  const closePurchaseForm = () => {
    if (isSubmitting) {
      return;
    }
    setIsPurchaseOpen(false);
  };

  const submitPurchase = async () => {
    const productName = purchaseForm.productName.trim();
    const productModel = purchaseForm.productModel.trim();
    const quantity = parseQuantityInput(purchaseForm.quantity);
    const unitCostValue = parseMoneyInput(purchaseForm.unitCost);

    if (!productName) {
      Taro.showToast({ title: '先填物品名称', icon: 'none' });
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      Taro.showToast({ title: '数量要大于 0', icon: 'none' });
      return;
    }

    if (!Number.isFinite(unitCostValue) || unitCostValue <= 0) {
      Taro.showToast({ title: '购买单价要大于 0', icon: 'none' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildPurchasePayload({
        ...purchaseForm,
        productId: productIdFromName(productName, productModel, products)
      });
      await requestTradeApi('/api/trade/purchases', {
        method: 'POST',
        header: {
          'content-type': 'application/json'
        },
        data: payload
      });
    } catch (error) {
      Taro.showToast({
        title: describeTradeRequestError(error),
        icon: 'none',
        duration: 1800
      });
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsPurchaseOpen(false);
    setPurchaseForm(initialPurchaseForm());
    Taro.showToast({ title: '采购入库成功', icon: 'success' });
    void loadTradeDashboard();
  };

  const handleQuickAdd = () => {
    Taro.showActionSheet({
      itemList: quickActions
    })
      .then((result) => {
        const action = quickActions[result.tapIndex];

        if (action === '采购入库') {
          openPurchaseForm();
          return;
        }

        if (action === '销售出库') {
          openSale();
          return;
        }

        if (action) {
          showReservedToast(action);
        }
      })
      .catch((error) => {
        if (isCancelError(error)) {
          return;
        }

        Taro.showToast({
          title: '打开快捷新增失败',
          icon: 'none',
          duration: 1600
        });
      });
  };

  const handleScan = () => {
    showReservedToast('扫码录入');
  };

  const openInventory = () => {
    void Taro.navigateTo({ url: '/pages/trade/inventory' });
  };

  const openHistory = () => {
    void Taro.navigateTo({ url: '/pages/trade/history' });
  };

  const openSale = () => {
    void Taro.navigateTo({ url: '/pages/trade/sale' });
  };

  return (
    <View className="page">
      <View className="hero">
        <View>
          <Text className="eyebrow">Personal Inventory</Text>
          <Text className="title">今天记录点什么？</Text>
        </View>
        <Button className="round-button" onClick={handleQuickAdd}>
          +
        </Button>
      </View>

      <View className="mode-grid">
        <View className="mode-card active">
          <Text className="mode-icon">¥</Text>
          <Text className="mode-title">买卖记录</Text>
          <Text className="mode-desc">采购、销售、库存、利润</Text>
        </View>
        <View className="mode-card">
          <Text className="mode-icon">⌂</Text>
          <Text className="mode-title">家庭物品</Text>
          <Text className="mode-desc">数量、位置、价格、提醒</Text>
        </View>
      </View>

      <View className="search-row">
        <Text className="search-icon">⌕</Text>
        <Text className="search-placeholder">搜索物品、单据</Text>
        <Button className="filter-button" onClick={() => showReservedToast('筛选')}>
          ≡
        </Button>
      </View>

      <View className="section-head">
        <Text>买卖概览</Text>
        <Text className="section-link" onClick={openInventory}>查看</Text>
      </View>
      <View className="card-row trade">
        {tradeCards.map((card) => (
          <View className="stat-card" key={card.label}>
            <Text className="stat-value">{card.value}</Text>
            <Text className="stat-label">{card.label}</Text>
            <Text className="stat-hint">{card.trend}</Text>
          </View>
        ))}
      </View>

      <View className="section-head">
        <Text>家庭概览</Text>
        <Text className="section-link">查看</Text>
      </View>
      <View className="card-row">
        {homeCards.map((card) => (
          <View className="stat-card home" key={card.label}>
            <Text className="stat-value">{card.value}</Text>
            <Text className="stat-label">{card.label}</Text>
            <Text className="stat-hint">{card.hint}</Text>
          </View>
        ))}
      </View>

      <View className="section-head">
        <Text>最近记录</Text>
        <Text className="section-link" onClick={openHistory}>全部</Text>
      </View>
      <View className="record-list">
        {recentRecords.map((record) => (
          <View className={record.empty ? 'record-card record-empty' : 'record-card'} key={`${record.title}-${record.time || record.amount}`}>
            <View className={record.empty ? 'thumb muted' : 'thumb'}>
              {getRecentRecordIcon(record)}
            </View>
            <View className="record-main">
              <Text className="record-title">{record.title}</Text>
              <Text className="record-desc">
                {record.type} · {record.amount}
              </Text>
            </View>
            <Text className="trend">↗</Text>
          </View>
        ))}
      </View>

      {isPurchaseOpen && (
        <View className="sheet-mask">
          <View className="purchase-sheet">
            <View className="sheet-head">
              <View>
                <Text className="sheet-eyebrow">买卖模式</Text>
                <Text className="sheet-title">采购入库</Text>
              </View>
              <Button className="sheet-close" onClick={closePurchaseForm}>
                ×
              </Button>
            </View>

            <View className="form-grid">
              <View className="field">
                <Text className="field-label">物品名称</Text>
                <Input
                  className="field-input"
                  placeholder="例如 蓝牙耳机"
                  value={purchaseForm.productName}
                  onInput={(event) => updatePurchaseForm('productName', event.detail.value)}
                />
              </View>

              <View className="field">
                <Text className="field-label">型号</Text>
                <Input
                  className="field-input"
                  placeholder="例如 BH-2026"
                  value={purchaseForm.productModel}
                  onInput={(event) => updatePurchaseForm('productModel', event.detail.value)}
                />
              </View>

              <View className="field">
                <Text className="field-label">供应商</Text>
                <Input
                  className="field-input"
                  placeholder="可不填"
                  value={purchaseForm.supplierName}
                  onInput={(event) => updatePurchaseForm('supplierName', event.detail.value)}
                />
              </View>

              <View className="field compact">
                <Text className="field-label">数量</Text>
                <Input
                  className="field-input"
                  type="number"
                  value={purchaseForm.quantity}
                  onInput={(event) => updatePurchaseForm('quantity', event.detail.value)}
                />
              </View>

              <View className="field compact">
                <Text className="field-label">购买单价</Text>
                <Input
                  className="field-input"
                  type="digit"
                  placeholder="例如 199"
                  value={purchaseForm.unitCost}
                  onInput={(event) => updatePurchaseForm('unitCost', event.detail.value)}
                />
              </View>

              <View className="field full">
                <Text className="field-label">备注</Text>
                <Input
                  className="field-input"
                  placeholder="批次、颜色、渠道等"
                  value={purchaseForm.note}
                  onInput={(event) => updatePurchaseForm('note', event.detail.value)}
                />
              </View>
            </View>

            <View className="purchase-summary">
              <Text>本次购买金额</Text>
              <Text className="summary-amount">¥{purchaseTotal.toFixed(2)}</Text>
            </View>

            <View className="sheet-actions">
              <Button className="ghost-button" onClick={closePurchaseForm}>
                取消
              </Button>
              <Button className="primary-button" loading={isSubmitting} onClick={submitPurchase}>
                确认入库
              </Button>
            </View>
          </View>
        </View>
      )}

      <View className="tabbar">
        <Text className="tab active">首页</Text>
        <Text className="tab" onClick={openInventory}>库存</Text>
        <Text className="tab center" onClick={handleScan}>
          扫码
        </Text>
        <Text className="tab">报表</Text>
        <Text className="tab">我的</Text>
      </View>
    </View>
  );
}
