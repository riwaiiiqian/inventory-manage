import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Text, View } from '@tarojs/components';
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

type SaleRecord = {
  orderNo: string;
  productName: string;
  productModel?: string;
  customerName?: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  costAmount: number;
  grossProfit: number;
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

type HistoryMode = 'purchase' | 'sale';

type DetailForm = {
  productName: string;
  productModel: string;
  quantity: string;
  unitAmount: string;
  partnerName: string;
  note: string;
};

const emptyDetailForm: DetailForm = {
  productName: '',
  productModel: '',
  quantity: '1',
  unitAmount: '',
  partnerName: '',
  note: ''
};

function formatMoney(value: number) {
  return `¥${Number(value || 0).toFixed(2)}`;
}

function formatDateTime(value?: string) {
  return value ? value.replace('T', ' ').slice(0, 16) : '暂无时间';
}

export default function History() {
  const [purchaseRecords, setPurchaseRecords] = useState<PurchaseRecord[]>([]);
  const [saleRecords, setSaleRecords] = useState<SaleRecord[]>([]);
  const [mode, setMode] = useState<HistoryMode>('purchase');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingOrderNo, setEditingOrderNo] = useState('');
  const [detailForm, setDetailForm] = useState<DetailForm>(emptyDetailForm);
  const [savingDetails, setSavingDetails] = useState(false);

  const loadRecords = async (targetPage: number, replace: boolean) => {
    setLoading(true);
    setError('');
    try {
      const [purchaseResult, saleResult] = await Promise.all([
        requestTradeApi<PurchasePage>(`/api/trade/purchases?page=${targetPage}&size=20`),
        requestTradeApi<SaleRecord[]>('/api/trade/sales')
      ]);
      const nextPurchases = Array.isArray(purchaseResult.data.items) ? purchaseResult.data.items : [];
      setPurchaseRecords((current) => (replace ? nextPurchases : current.concat(nextPurchases)));
      setSaleRecords(Array.isArray(saleResult.data) ? saleResult.data : []);
      setPage(purchaseResult.data.page);
      setTotal(purchaseResult.data.total);
      setTotalPages(purchaseResult.data.totalPages);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords(1, true);
  }, []);

  const activeRecords = useMemo(
    () => (mode === 'purchase' ? purchaseRecords : saleRecords),
    [mode, purchaseRecords, saleRecords]
  );

  const updateForm = (field: keyof DetailForm, value: string) => {
    setDetailForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const openDetailEditor = (record: PurchaseRecord | SaleRecord, nextMode: HistoryMode) => {
    const isPurchase = nextMode === 'purchase';
    setEditingOrderNo(record.orderNo);
    setMode(nextMode);
    setDetailForm({
      productName: record.productName,
      productModel: record.productModel || '',
      quantity: String(record.quantity),
      unitAmount: String(isPurchase
        ? (record as PurchaseRecord).unitCost
        : (record as SaleRecord).unitPrice),
      partnerName: isPurchase
        ? (record as PurchaseRecord).supplierName || ''
        : (record as SaleRecord).customerName || '',
      note: record.note || ''
    });
  };

  const closeDetailEditor = () => {
    if (!savingDetails) {
      setEditingOrderNo('');
    }
  };

  const submitDetailUpdate = async () => {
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
      Taro.showToast({ title: '单价要大于 0', icon: 'none' });
      return;
    }

    setSavingDetails(true);
    setError('');
    try {
      const resource = mode === 'purchase' ? 'purchases' : 'sales';
      await requestTradeApi(`/api/trade/${resource}/${editingOrderNo}`, {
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
      setEditingOrderNo('');
      Taro.showToast({ title: '流水明细已更新', icon: 'success' });
      void loadRecords(1, true);
    } catch (requestError) {
      setError(tradeRequestErrorMessage(requestError));
    } finally {
      setSavingDetails(false);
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
          <Text className="trade-title">出入库记录</Text>
        </View>
        <Button className="small-action" onClick={() => Taro.navigateTo({ url: '/pages/trade/inventory' })}>
          查看库存
        </Button>
      </View>

      <View className="history-tabs">
        <Button
          className={mode === 'purchase' ? 'history-tab active' : 'history-tab'}
          onClick={() => setMode('purchase')}
        >
          入库 {purchaseRecords.length}
        </Button>
        <Button
          className={mode === 'sale' ? 'history-tab active' : 'history-tab'}
          onClick={() => setMode('sale')}
        >
          出库 {saleRecords.length}
        </Button>
      </View>

      <View className="history-summary">
        <Text>{mode === 'purchase' ? `共 ${total} 条入库记录` : `共 ${saleRecords.length} 条出库记录`}</Text>
        <Text className="trade-section-meta">{loading ? '加载中' : `第 ${page} / ${totalPages || 1} 页`}</Text>
      </View>

      {error && <Text className="trade-error">{error}</Text>}

      <View className="history-list">
        {!loading && activeRecords.length === 0 && (
          <Text className="empty-state">{mode === 'purchase' ? '暂无入库记录' : '暂无出库记录'}</Text>
        )}

        {mode === 'purchase' && purchaseRecords.map((record) => (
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
              <Text>购买单价 {formatMoney(record.unitCost)}</Text>
              <Text>购买金额 {formatMoney(record.totalAmount)}</Text>
              <Text>供应方 {record.supplierName || '默认供应方'}</Text>
            </View>
            <Button className="history-edit" onClick={() => openDetailEditor(record, 'purchase')}>
              编辑流水明细
            </Button>
            {record.note && <Text className="history-note">{record.note}</Text>}
          </View>
        ))}

        {mode === 'sale' && saleRecords.map((record) => (
          <View className="history-card sale-history-card" key={record.orderNo}>
            <View className="history-card-head">
              <View>
                <Text className="history-title">
                  {record.productName} {record.productModel || ''}
                </Text>
                <Text className="history-order">
                  {record.orderNo} · {formatDateTime(record.createdAt)}
                </Text>
              </View>
              <Text className="history-amount sale-amount">{formatMoney(record.totalAmount)}</Text>
            </View>
            <View className="history-grid">
              <Text>数量 {record.quantity}</Text>
              <Text>销售单价 {formatMoney(record.unitPrice)}</Text>
              <Text>销售金额 {formatMoney(record.totalAmount)}</Text>
              <Text>成本金额 {formatMoney(record.costAmount)}</Text>
              <Text className="history-recovery">回血 {formatMoney(record.grossProfit)}</Text>
              <Text>客户 / 渠道 {record.customerName || '未填写'}</Text>
            </View>
            <Button className="history-edit sale-edit" onClick={() => openDetailEditor(record, 'sale')}>
              编辑流水明细
            </Button>
            {record.note && <Text className="history-note">{record.note}</Text>}
          </View>
        ))}
      </View>

      {mode === 'purchase' && page < totalPages && (
        <Button
          className="load-more"
          loading={loading}
          disabled={loading}
          onClick={() => void loadRecords(page + 1, false)}
        >
          加载更多
        </Button>
      )}

      {editingOrderNo && (
        <View className="amount-mask">
          <View className="amount-sheet">
            <View className="adjustment-head">
              <View>
                <Text className="adjustment-eyebrow">流水管理</Text>
                <Text className="adjustment-title">编辑流水明细</Text>
              </View>
              <Button className="adjustment-close" onClick={closeDetailEditor}>
                ×
              </Button>
            </View>

            <View className="sale-field adjustment-field">
              <Text className="sale-label">物品名称</Text>
              <Input
                className="sale-input"
                value={detailForm.productName}
                onInput={(event) => updateForm('productName', event.detail.value)}
              />
            </View>
            <View className="sale-field adjustment-field">
              <Text className="sale-label">型号</Text>
              <Input
                className="sale-input"
                value={detailForm.productModel}
                onInput={(event) => updateForm('productModel', event.detail.value)}
              />
            </View>
            <View className="sale-row adjustment-field">
              <View className="sale-field">
                <Text className="sale-label">数量</Text>
                <Input
                  className="sale-input"
                  type="number"
                  value={detailForm.quantity}
                  onInput={(event) => updateForm('quantity', event.detail.value)}
                />
              </View>
              <View className="sale-field">
                <Text className="sale-label">{mode === 'purchase' ? '购买单价' : '销售单价'}</Text>
                <Input
                  className="sale-input"
                  type="digit"
                  value={detailForm.unitAmount}
                  onInput={(event) => updateForm('unitAmount', event.detail.value)}
                />
              </View>
            </View>
            <View className="sale-field adjustment-field">
              <Text className="sale-label">{mode === 'purchase' ? '供应方' : '客户 / 渠道'}</Text>
              <Input
                className="sale-input"
                value={detailForm.partnerName}
                onInput={(event) => updateForm('partnerName', event.detail.value)}
              />
            </View>
            <View className="sale-field adjustment-field">
              <Text className="sale-label">备注</Text>
              <Input
                className="sale-input"
                value={detailForm.note}
                onInput={(event) => updateForm('note', event.detail.value)}
              />
            </View>

            <Text className="amount-hint">
              保存后会同步更新库存、流水前后数量
              {mode === 'purchase' ? '和物品成本价' : '和回血'}
            </Text>
            <View className="adjustment-actions">
              <Button className="adjustment-cancel" onClick={closeDetailEditor}>
                取消
              </Button>
              <Button className="adjustment-submit" loading={savingDetails} onClick={submitDetailUpdate}>
                保存明细
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
