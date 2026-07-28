export default defineAppConfig({
  pages: ['pages/index/index', 'pages/trade/inventory', 'pages/trade/history', 'pages/trade/sale'],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#f1f5f9',
    navigationBarTitleText: '库存小记',
    navigationBarTextStyle: 'black'
  }
});
