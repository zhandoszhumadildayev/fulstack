import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getToken } from '../services/api';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [message, setMessage] = useState('');
  const [stockForm, setStockForm] = useState({ ticker: '', name: '', price: '' });
  const [priceForm, setPriceForm] = useState('');
  const [tradeShares, setTradeShares] = useState({});

  async function loadData() {
    const [me, allStocks] = await Promise.all([api('/auth/me'), api('/stocks')]);
    setProfile(me);
    setStocks(allStocks);
    if (me.stock) setPriceForm(me.stock.price);
  }

  useEffect(() => {
    if (!getToken()) return navigate('/login');
    loadData().catch(err => setMessage(err.message));
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const socket = new WebSocket(WS_URL, token);

    socket.onmessage = event => {
      const data = JSON.parse(event.data);
      if (data.type === 'TICKER_UPDATE') {
        setStocks(prev => prev.map(stock => stock.ticker === data.payload.ticker ? { ...stock, price: data.payload.price } : stock));
        setProfile(prev => prev ? {
          ...prev,
          stock: prev.stock?.ticker === data.payload.ticker ? { ...prev.stock, price: data.payload.price } : prev.stock,
          holdings: prev.holdings.map(h => h.stock.ticker === data.payload.ticker ? { ...h, stock: { ...h.stock, price: data.payload.price } } : h)
        } : prev);
      }
    };

    return () => socket.close();
  }, []);

  const totalValuation = useMemo(() => {
    if (!profile) return 0;
    const holdingsValue = profile.holdings.reduce((sum, h) => sum + h.shares * h.stock.price, 0);
    return profile.user.walletBalance + holdingsValue;
  }, [profile]);

  async function createStock(e) {
    e.preventDefault();
    try {
      await api('/stocks', { method: 'POST', body: JSON.stringify(stockForm) });
      setMessage('Stock created successfully');
      await loadData();
    } catch (err) { setMessage(err.message); }
  }

  async function updatePrice(e) {
    e.preventDefault();
    try {
      await api(`/stocks/${profile.stock._id}/price`, { method: 'PATCH', body: JSON.stringify({ price: priceForm }) });
      setMessage('Price updated and broadcasted');
      await loadData();
    } catch (err) { setMessage(err.message); }
  }

  async function trade(type, stockId) {
    try {
      await api(`/trades/${type}`, { method: 'POST', body: JSON.stringify({ stockId, shares: tradeShares[stockId] || 1 }) });
      setMessage(`${type} success`);
      await loadData();
    } catch (err) { setMessage(err.message); }
  }

  if (!profile) return <p>Loading...</p>;

  return (
    <div className="dashboard">
      <header className="hero">
        <div>
          <p className="eyebrow">Personal Exchange</p>
          <h1>Welcome, {profile.user.name}</h1>
          <p>Real-time trading platform with native WebSockets.</p>
        </div>
        <div className="valuation-card">
          <span>Total Valuation</span>
          <strong>${totalValuation.toFixed(2)}</strong>
          <small>Wallet: ${profile.user.walletBalance.toFixed(2)}</small>
        </div>
      </header>

      {message && <p className="message">{message}</p>}

      <section className="grid two">
        <div className="panel">
          <h2>My Stock</h2>
          {profile.stock ? (
            <form onSubmit={updatePrice}>
              <p className="ticker">${profile.stock.ticker}</p>
              <p>{profile.stock.name}</p>
              <input type="number" step="0.01" value={priceForm} onChange={e => setPriceForm(e.target.value)} />
              <button>Update Price</button>
            </form>
          ) : (
            <form onSubmit={createStock}>
              <input placeholder="Ticker, example DEV" value={stockForm.ticker} onChange={e => setStockForm({ ...stockForm, ticker: e.target.value })} />
              <input placeholder="Company name" value={stockForm.name} onChange={e => setStockForm({ ...stockForm, name: e.target.value })} />
              <input placeholder="Start price" type="number" step="0.01" value={stockForm.price} onChange={e => setStockForm({ ...stockForm, price: e.target.value })} />
              <button>Create Stock</button>
            </form>
          )}
        </div>

        <div className="panel">
          <h2>My Holdings</h2>
          {profile.holdings.length === 0 ? <p>No shares yet.</p> : profile.holdings.map(h => (
            <div className="holding" key={h._id}>
              <span>${h.stock.ticker}</span>
              <span>{h.shares} shares</span>
              <b>${(h.shares * h.stock.price).toFixed(2)}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Market</h2>
        <div className="market-grid">
          {stocks.map(stock => (
            <article className="stock-card" key={stock._id}>
              <h3>${stock.ticker}</h3>
              <p>{stock.name}</p>
              <strong>${stock.price.toFixed(2)}</strong>
              <small>Owner: {stock.owner?.name || 'User'}</small>
              <input type="number" min="1" value={tradeShares[stock._id] || ''} placeholder="Shares" onChange={e => setTradeShares({ ...tradeShares, [stock._id]: e.target.value })} />
              <div className="actions">
                <button onClick={() => trade('buy', stock._id)}>Buy</button>
                <button className="secondary" onClick={() => trade('sell', stock._id)}>Sell</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
