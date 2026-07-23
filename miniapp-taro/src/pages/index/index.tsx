import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import './index.scss';

const tradeCards = [
  { label: '库存金额', value: '¥42,860', hint: '+8.2%' },
  { label: '今日销售', value: '¥1,280', hint: '+12%' },
  { label: '低库存', value: '6', hint: '需补货' }
];

const homeCards = [
  { label: '物品总数', value: '286', hint: '12 类' },
  { label: '家庭估值', value: '¥18,430', hint: '+3.5%' },
  { label: '快过期', value: '5', hint: '7 天内' }
];

const records = [
  { title: '蓝牙耳机', desc: '销售出库 · ¥299', trend: 'up' },
  { title: '咖啡豆', desc: '厨房 · 2 袋 · 待补货', trend: 'warn' },
  { title: '手机支架', desc: '采购入库 · ¥560', trend: 'up' }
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

export default function Index() {
  const handleQuickAdd = () => {
    Taro.showActionSheet({
      itemList: quickActions
    })
      .then((result) => {
        const action = quickActions[result.tapIndex];

        if (!action) {
          return;
        }

        showReservedToast(action);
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
        <Text className="search-placeholder">搜索商品、物品、单据</Text>
        <Button className="filter-button" onClick={() => showReservedToast('筛选')}>
          ☷
        </Button>
      </View>

      <View className="section-head">
        <Text>买卖概览</Text>
        <Text className="section-link">查看</Text>
      </View>
      <View className="card-row">
        {tradeCards.map((card) => (
          <View className="stat-card" key={card.label}>
            <Text className="stat-value">{card.value}</Text>
            <Text className="stat-label">{card.label}</Text>
            <Text className="stat-hint">{card.hint}</Text>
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
        <Text className="section-link">全部</Text>
      </View>
      <View className="record-list">
        {records.map((record) => (
          <View className="record-card" key={record.title}>
            <View className="thumb">{record.title.slice(0, 1)}</View>
            <View className="record-main">
              <Text className="record-title">{record.title}</Text>
              <Text className="record-desc">{record.desc}</Text>
            </View>
            <Text className={record.trend === 'warn' ? 'trend warn' : 'trend'}>
              {record.trend === 'warn' ? '!' : '↗'}
            </Text>
          </View>
        ))}
      </View>

      <View className="tabbar">
        <Text className="tab active">首页</Text>
        <Text className="tab">库存</Text>
        <Text className="tab center" onClick={handleScan}>
          扫码
        </Text>
        <Text className="tab">报表</Text>
        <Text className="tab">我的</Text>
      </View>
    </View>
  );
}

