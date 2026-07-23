export const summaryCards = [
  { label: '库存总金额', value: '¥42,860', delta: '+8.2%', tone: 'blue' },
  { label: '30天销售额', value: '¥18,620', delta: '+12.4%', tone: 'green' },
  { label: '30天利润', value: '¥5,260', delta: '+6.8%', tone: 'yellow' },
  { label: '家庭总估值', value: '¥18,430', delta: '+3.5%', tone: 'cyan' }
];

export const tradeRows = [
  { name: '蓝牙耳机', stock: 42, amount: '¥12,800', status: '正常' },
  { name: '手机支架', stock: 8, amount: '¥8,600', status: '低库存' },
  { name: 'Type-C 数据线', stock: 126, amount: '¥5,200', status: '正常' },
  { name: '移动电源', stock: 5, amount: '¥4,980', status: '低库存' }
];

export const homeRows = [
  { name: '咖啡豆', location: '厨房', qty: '2 袋', status: '待补货' },
  { name: '感冒药', location: '药箱', qty: '1 盒', status: '快过期' },
  { name: '洗衣液', location: '阳台', qty: '3 瓶', status: '充足' },
  { name: '备用电池', location: '储物柜', qty: '12 节', status: '充足' }
];

export const trendOption = {
  tooltip: { trigger: 'axis' },
  legend: { data: ['销售额', '利润'], top: 0, textStyle: { color: '#64748b' } },
  grid: { left: 36, right: 20, top: 44, bottom: 30 },
  xAxis: {
    type: 'category',
    data: ['07-15', '07-16', '07-17', '07-18', '07-19', '07-20', '07-21'],
    axisLine: { lineStyle: { color: '#cbd5e1' } },
    axisLabel: { color: '#64748b' }
  },
  yAxis: {
    type: 'value',
    axisLabel: { color: '#64748b' },
    splitLine: { lineStyle: { color: '#e2e8f0' } }
  },
  series: [
    { name: '销售额', type: 'line', smooth: true, data: [930, 1280, 860, 1420, 1660, 1200, 1880], color: '#2563eb' },
    { name: '利润', type: 'line', smooth: true, data: [260, 360, 180, 410, 520, 330, 610], color: '#16a34a' }
  ]
};

export const rankingOption = {
  tooltip: {},
  grid: { left: 64, right: 20, top: 18, bottom: 26 },
  xAxis: {
    type: 'value',
    axisLabel: { color: '#94a3b8' },
    splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } }
  },
  yAxis: {
    type: 'category',
    data: ['数据线', '手机支架', '蓝牙耳机'],
    axisLabel: { color: '#e2e8f0' }
  },
  series: [
    {
      type: 'bar',
      data: [5200, 8600, 12800],
      color: '#38bdf8',
      barWidth: 14
    }
  ]
};

export const homePieOption = {
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: '#cbd5e1' } },
  series: [
    {
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['50%', '45%'],
      data: [
        { name: '食品', value: 36 },
        { name: '日用品', value: 28 },
        { name: '数码', value: 22 },
        { name: '药品', value: 14 }
      ],
      color: ['#38bdf8', '#22c55e', '#f59e0b', '#ef4444']
    }
  ]
};

