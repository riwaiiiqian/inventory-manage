import ReactECharts from 'echarts-for-react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Home,
  LogOut,
  PackagePlus,
  Search,
  ShoppingCart,
  Users
} from 'lucide-react';
import { homePieOption, homeRows, rankingOption, summaryCards, tradeRows, trendOption } from './data/mock';

const navItems = [
  { label: '工作台', icon: BarChart3, active: true },
  { label: '买卖管理', icon: ShoppingCart },
  { label: '家庭物品', icon: Home },
  { label: '账号', icon: Users }
];

function toneClass(tone: string) {
  return `tone-${tone}`;
}

export function App() {
  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">IM</div>
          <div>
            <strong>Inventory</strong>
            <span>个人记录系统</span>
          </div>
        </div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <button className={item.active ? 'active' : ''} key={item.label} type="button">
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button className="logout-button" type="button">
          <LogOut size={18} />
          <span>退出</span>
        </button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p>云端自用版</p>
            <h1>双模式进销存与家庭物品记录</h1>
          </div>
          <div className="search-box">
            <Search size={18} />
            <input placeholder="搜索商品、物品、单据" />
          </div>
        </header>

        <section className="summary-grid">
          {summaryCards.map((card) => (
            <article className={`metric-card ${toneClass(card.tone)}`} key={card.label}>
              <span>{card.label}</span>
              <strong>{card.value}</strong>
              <small>{card.delta}</small>
            </article>
          ))}
        </section>

        <section className="workspace-grid">
          <article className="panel">
            <div className="panel-title">
              <div>
                <p>Trade Mode</p>
                <h2>买卖库存</h2>
              </div>
              <button type="button">
                <PackagePlus size={16} />
                <span>新增入库</span>
              </button>
            </div>
            <div className="table-list">
              {tradeRows.map((row) => (
                <div className="table-row" key={row.name}>
                  <div>
                    <strong>{row.name}</strong>
                    <span>库存 {row.stock} 件</span>
                  </div>
                  <span>{row.amount}</span>
                  <em className={row.status === '低库存' ? 'warn' : 'ok'}>{row.status}</em>
                </div>
              ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-title">
              <div>
                <p>Home Mode</p>
                <h2>家庭物品</h2>
              </div>
              <button type="button">
                <Boxes size={16} />
                <span>新增物品</span>
              </button>
            </div>
            <div className="table-list">
              {homeRows.map((row) => (
                <div className="table-row" key={row.name}>
                  <div>
                    <strong>{row.name}</strong>
                    <span>{row.location} · {row.qty}</span>
                  </div>
                  <em className={row.status === '充足' ? 'ok' : 'warn'}>{row.status}</em>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="dashboard-screen">
          <div className="screen-heading">
            <div>
              <p>Visualization</p>
              <h2>经营与家庭总览大屏</h2>
            </div>
            <span>
              <AlertTriangle size={16} />
              20 条提醒
            </span>
          </div>
          <div className="chart-grid">
            <article className="chart-panel wide">
              <h3>销售额 / 利润趋势</h3>
              <ReactECharts option={trendOption} style={{ height: 260 }} />
            </article>
            <article className="chart-panel">
              <h3>库存金额排行</h3>
              <ReactECharts option={rankingOption} style={{ height: 260 }} />
            </article>
            <article className="chart-panel">
              <h3>家庭分类占比</h3>
              <ReactECharts option={homePieOption} style={{ height: 260 }} />
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}

