import React, { useEffect, useState } from "react";
import { formatMoney } from "../storage.js";

const ORDER_STATUSES = [
  "Yangi",
  "Qabul qilindi",
  "Tayyorlanmoqda",
  "Yetkazib berilmoqda",
  "Yetkazildi",
  "Bekor qilindi",
];

const TABS = [
  ["dash", "📊 Dashboard"],
  ["analytics", "📈 Analitika"],
  ["prods", "📦 Mahsulotlar"],
  ["ords", "🧾 Buyurtmalar"],
  ["cust", "👥 Mijozlar"],
  ["stock", "🏬 Ombor"],
  ["admins", "🛡️ Adminlar"],
  ["sets", "⚙️ Sozlamalar"],
];

const SETTING_FIELDS = [
  ["phone", "Do‘kon telefoni"],
  ["tg", "Telegram username (@siz)"],
  ["wa", "WhatsApp raqami"],
  ["ig", "Instagram username"],
  ["addr", "Manzil"],
  ["hours", "Ish vaqti"],
  ["maps", "Google Maps havolasi"],
  ["slogan", "Banner shiori"],
  ["heroText", "Banner matni"],
];

function ProductEditor({ draft, onChange, onImage, onSave, onCancel, editing }) {
  const field = (key) => (event) => onChange(key, event.target.value);
  const onFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onImage(file);
  };

  return (
    <form
      className="f product-editor"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <h3>{editing ? `Tahrirlash: ${draft.name}` : "Yangi mahsulot qo‘shish"}</h3>
      <div className="row2">
        <div>
          <label htmlFor="fN">Mahsulot nomi</label>
          <input id="fN" required value={draft.name} onChange={field("name")} />
        </div>
        <div>
          <label htmlFor="fCode">Mahsulot kodi</label>
          <input id="fCode" required value={draft.code} onChange={field("code")} />
        </div>
      </div>
      <div className="row2">
        <div>
          <label htmlFor="fC">Kategoriya</label>
          <select id="fC" value={draft.cat} onChange={field("cat")}>
            <option value="care">Avtokosmetika</option>
            <option value="paint">Avtokraska</option>
          </select>
        </div>
        <div>
          <label htmlFor="fE">Rasm bo‘lmasa emoji</label>
          <input id="fE" value={draft.emoji} onChange={field("emoji")} />
        </div>
      </div>
      <div className="row2">
        <div>
          <label htmlFor="fP">Narxi (so‘m)</label>
          <input
            id="fP"
            type="number"
            min="0"
            step="1000"
            required
            value={draft.price}
            onChange={field("price")}
          />
        </div>
        <div>
          <label htmlFor="fOld">Eski narxi (so‘m, 0 = yo‘q)</label>
          <input
            id="fOld"
            type="number"
            min="0"
            step="1000"
            value={draft.oldPrice}
            onChange={field("oldPrice")}
          />
        </div>
      </div>
      <div>
        <label htmlFor="fD">Tavsif</label>
        <textarea
          id="fD"
          rows="3"
          value={draft.desc}
          onChange={field("desc")}
        />
      </div>
      <div>
        <label htmlFor="fI">Rasm (1 MB gacha)</label>
        <input
          className="product-image-input"
          id="fI"
          type="file"
          accept="image/*"
          onChange={onFile}
        />
        {draft.img && (
          <div className="image-preview">
            <img src={draft.img} alt="Mahsulot rasmi" />
            <button
              className="btn ghost sm"
              type="button"
              onClick={() => onChange("img", "")}
            >
              Rasmni olib tashlash
            </button>
          </div>
        )}
      </div>
      <div className="row2">
        <label className="check-label">
          <input
            type="checkbox"
            checked={draft.stock}
            onChange={(event) => onChange("stock", event.target.checked)}
          />
          Sotuvda mavjud
        </label>
        <div>
          <label htmlFor="fQ">Ombordagi soni</label>
          <input
            id="fQ"
            type="number"
            min="0"
            step="1"
            value={draft.qty}
            onChange={field("qty")}
          />
        </div>
      </div>
      <div className="editor-actions">
        <button className="btn" type="submit">
          Saqlash
        </button>
        <button className="btn ghost" type="button" onClick={onCancel}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

export default function AdminPanel({
  open,
  onClose,
  tab,
  onTabChange,
  products,
  orders,
  users,
  settings,
  draft,
  editing,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onDraftChange,
  onImage,
  onSaveProduct,
  onCancelProduct,
  onOrderStatus,
  onDeleteOrder,
  onStockAdjust,
  onSaveSettings,
  onExport,
  onPromoteUser,
  onCreateAdmin,
  onDeleteAdmin,
  cloudMode,
  theme,
  onThemeToggle,
}) {
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [stockAmounts, setStockAmounts] = useState({});
  const [adminForm, setAdminForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const liveOrders = orders.filter((order) => order.status !== "Bekor qilindi");
  const revenue = liveOrders.reduce((sum, order) => sum + (order.total || 0), 0);
  const today = new Date().toDateString();
  const todayOrders = orders.filter(
    (order) => new Date(order.ts).toDateString() === today
  ).length;
  const customerCount = new Set(orders.map((order) => order.phone)).size;
  const lowStock = products.filter(
    (product) => product.qty > 0 && product.qty <= 5
  );
  const weeklySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    const day = date.toDateString();
    return {
      label: `${date.getDate()}/${date.getMonth() + 1}`,
      amount: liveOrders
        .filter((order) => new Date(order.ts).toDateString() === day)
        .reduce((sum, order) => sum + (order.total || 0), 0),
    };
  });
  const maxSales = Math.max(1, ...weeklySales.map((item) => item.amount));

  const thirtyDays = Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (29 - index));
    const day = date.toDateString();
    const amount = liveOrders
      .filter((order) => new Date(order.ts).toDateString() === day)
      .reduce((sum, order) => sum + (order.total || 0), 0);
    return { date, label: `${date.getDate()}/${date.getMonth() + 1}`, amount };
  });
  const maxThirtyDay = Math.max(1, ...thirtyDays.map((item) => item.amount));
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthlyOrders = liveOrders.filter(
    (order) => new Date(order.ts) >= monthStart
  );
  const monthlyRevenue = monthlyOrders.reduce(
    (sum, order) => sum + (order.total || 0),
    0
  );
  const averageCheck = liveOrders.length
    ? revenue / liveOrders.length
    : 0;
  const statusCounts = ORDER_STATUSES.reduce((counts, status) => {
    counts[status] = orders.filter(
      (order) => (order.status || "Yangi") === status
    ).length;
    return counts;
  }, {});
  const statusTotal = Math.max(
    1,
    Object.values(statusCounts).reduce((sum, count) => sum + count, 0)
  );
  const topProducts = Object.values(
    liveOrders.reduce((ranking, order) => {
      (order.items || []).forEach((item) => {
        const name = item.name || "Noma’lum mahsulot";
        ranking[name] ||= { name, qty: 0, revenue: 0 };
        ranking[name].qty += Number(item.qty) || 0;
        ranking[name].revenue +=
          (Number(item.price) || 0) * (Number(item.qty) || 0);
      });
      return ranking;
    }, {})
  )
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 5);
  const topCustomers = Object.values(
    orders.reduce((customers, order) => {
      const key = order.phone || "Noma’lum";
      customers[key] ||= {
        name: order.name || "Mijoz",
        phone: key,
        count: 0,
        total: 0,
      };
      customers[key].count += 1;
      customers[key].total += Number(order.total) || 0;
      return customers;
    }, {})
  )
    .sort((a, b) => b.total - a.total || b.count - a.count)
    .slice(0, 5);
  const categoryRevenue = {
    Avtokosmetika: products
      .filter((product) => product.cat === "care")
      .reduce((sum, product) => sum + product.qty, 0),
    Avtokraska: products
      .filter((product) => product.cat === "paint")
      .reduce((sum, product) => sum + product.qty, 0),
  };
  const outOfStock = products.filter((product) => product.qty <= 0).length;
  const totalStock = products.reduce(
    (sum, product) => sum + (Number(product.qty) || 0),
    0
  );

  const changeSettings = (key, value) =>
    setSettingsDraft((previous) => ({ ...previous, [key]: value }));

  return (
    <div className="admin-shell" id="adminPage">
      <header className="admin-header">
        <div>
          <small>CARSOL AUTO</small>
          <h1>Admin panel</h1>
        </div>
        <div className="admin-header-actions">
          <button
            className="admin-theme-toggle"
            type="button"
            aria-label="Rang mavzusini almashtirish"
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            onClick={onThemeToggle}
          >
            {theme === "dark" ? "☀️" : "🌙"}
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            className="admin-close"
            type="button"
            aria-label="Saytga qaytish"
            onClick={onClose}
          >
            ← Saytga qaytish
          </button>
        </div>
      </header>
      <main className="admin-layout">
      <div className="tabs" role="tablist" aria-label="Admin bo‘limlari">
        {TABS.map(([key, label]) => (
          <button
            className={`fb${tab === key ? " on" : ""}`}
            type="button"
            role="tab"
            aria-selected={tab === key}
            key={key}
            onClick={() => onTabChange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "dash" && (
        <div className="admin-content" id="tDash">
          <div className="kpis">
            {[
              ["Mahsulotlar", products.length],
              ["Buyurtmalar", orders.length],
              ["Bugungi", todayOrders],
              [
                "Yangi",
                orders.filter((order) => (order.status || "Yangi") === "Yangi")
                  .length,
              ],
              ["Mijozlar", customerCount],
              ["Umumiy savdo", formatMoney(revenue) || "0"],
            ].map(([label, value]) => (
              <div className="kpi" key={label}>
                <small>{label}</small>
                <b>{value}</b>
              </div>
            ))}
          </div>
          {lowStock.length > 0 && (
            <div className="warn">
              ⚠️ Kam qoldi:{" "}
              {lowStock
                .map((product) => `${product.name} (${product.qty})`)
                .join(", ")}
            </div>
          )}
          {orders.filter((order) => (order.status || "Yangi") === "Yangi").length > 0 && (
            <div className="admin-notification">
              <span className="admin-notification-icon">🔔</span>
              <div>
                <b>Yangi buyurtmalar mavjud</b>
                <small>
                  {orders.filter((order) => (order.status || "Yangi") === "Yangi").length} ta
                  mijoz savdosi navbatda
                </small>
              </div>
              <button
                className="btn ghost sm"
                type="button"
                onClick={() => onTabChange("ords")}
              >
                Ko‘rish
              </button>
            </div>
          )}
          <h3 style={{ margin: "16px 0 8px" }}>Oxirgi 7 kun savdosi</h3>
          <div className="bars">
            {weeklySales.map((day) => (
              <div key={day.label}>
                <i
                  style={{
                    height: `${Math.max(3, (day.amount / maxSales) * 100)}%`,
                  }}
                  title={formatMoney(day.amount) || "0"}
                />
                <small>{day.label}</small>
              </div>
            ))}
          </div>
          <button
            className="btn ghost sm"
            type="button"
            style={{ marginTop: 14 }}
            onClick={onExport}
          >
            ⬇ Hisobotni yuklab olish (CSV)
          </button>

          <div className="dashboard-insights">
            <div className="insight-card">
              <small>O‘rtacha chek</small>
              <b>{formatMoney(averageCheck) || "0 so‘m"}</b>
              <span>Har bir faol buyurtma uchun</span>
            </div>
            <div className="insight-card">
              <small>Ushbu oy savdo</small>
              <b>{formatMoney(monthlyRevenue) || "0 so‘m"}</b>
              <span>{monthlyOrders.length} ta buyurtma</span>
            </div>
            <div className="insight-card">
              <small>Jami ombor</small>
              <b>{totalStock} dona</b>
              <span>{outOfStock} dona mahsulot tugagan</span>
            </div>
          </div>

          <div className="dashboard-panels">
            <div className="status-panel">
              <div className="panel-heading">
                <h3>Buyurtma holati</h3>
                <span>{orders.length} ta</span>
              </div>
              {ORDER_STATUSES.map((status) => (
                <div className="status-row" key={status}>
                  <div>
                    <span>{status}</span>
                    <b>{statusCounts[status]}</b>
                  </div>
                  <div className="status-track">
                    <i
                      style={{
                        width: `${(statusCounts[status] / statusTotal) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="top-panel">
              <div className="panel-heading">
                <h3>Eng yaxshi mahsulotlar</h3>
                <span>TOP 5</span>
              </div>
              {topProducts.length ? (
                topProducts.map((product, index) => (
                  <div className="top-product-row" key={product.name}>
                    <b className="rank">#{index + 1}</b>
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.qty} dona sotilgan</small>
                    </div>
                    <span>{formatMoney(product.revenue)}</span>
                  </div>
                ))
              ) : (
                <p className="empty">Ma’lumotlar hozircha yo‘q.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="admin-content" id="tAnalytics">
          <div className="analytics-header">
            <div>
              <small>BUSINESS INTELLIGENCE</small>
              <h2>30 kunlik analitika</h2>
            </div>
            <span className="live-indicator"><i /> Jonli ma’lumot</span>
          </div>

          <div className="analytics-kpis">
            <div className="kpi">
              <small>Faol buyurtmalar</small>
              <b>{liveOrders.length}</b>
            </div>
            <div className="kpi">
              <small>Umumiy savdo</small>
              <b>{formatMoney(revenue) || "0 so‘m"}</b>
            </div>
            <div className="kpi">
              <small>O‘rtacha buyurtma</small>
              <b>{formatMoney(averageCheck) || "0 so‘m"}</b>
            </div>
            <div className="kpi">
              <small>KPI mijozlar</small>
              <b>{customerCount}</b>
            </div>
          </div>

          <div className="analytics-chart-card">
            <div className="panel-heading">
              <h3>Kunlik savdo grafigi</h3>
              <span>30 kun</span>
            </div>
            <div className="month-bars">
              {thirtyDays.map((day) => (
                <div
                  key={day.label}
                  title={`${day.label}: ${formatMoney(day.amount) || "0 so‘m"}`}
                >
                  <i
                    style={{
                      height: `${Math.max(
                        day.amount > 0 ? 8 : 2,
                        (day.amount / maxThirtyDay) * 100
                      )}%`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="analytics-panels">
            <div className="top-panel">
              <div className="panel-heading">
                <h3>VIP mijozlar</h3>
                <span>TOP 5</span>
              </div>
              {topCustomers.map((customer, index) => (
                <div className="top-product-row" key={customer.phone}>
                  <b className="rank">#{index + 1}</b>
                  <div>
                    <strong>{customer.name}</strong>
                    <small>{customer.phone} · {customer.count} buyurtma</small>
                  </div>
                  <span>{formatMoney(customer.total)}</span>
                </div>
              ))}
            </div>

            <div className="category-panel">
              <div className="panel-heading">
                <h3>Kategoriya holati</h3>
                <span>Ombor soni</span>
              </div>
              {Object.entries(categoryRevenue).map(([name, qty]) => (
                <div className="category-row" key={name}>
                  <div>
                    <span>{name}</span>
                    <b>{qty} dona</b>
                  </div>
                  <div className="status-track">
                    <i
                      style={{
                        width: `${totalStock
                          ? (qty / totalStock) * 100
                          : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "prods" && (
        <div className="admin-content" id="tProds">
          <div className="admin-section-heading">
            <h3>Mahsulotlar katalogi</h3>
            <button className="btn sm" type="button" onClick={onAddProduct}>
              + Mahsulot qo‘shish
            </button>
          </div>
          {products.length ? (
            products.map((product) => (
              <div className="adm-it" key={product.id}>
                <div className="th">
                  {product.img ? (
                    <img src={product.img} alt="" />
                  ) : (
                    product.emoji
                  )}
                </div>
                <div className="nm">
                  {product.name}
                  <small>
                    {product.code} ·{" "}
                    {product.cat === "care" ? "Avtokosmetika" : "Avtokraska"} ·{" "}
                    {formatMoney(product.price) || "Narx so‘raladi"}
                    {product.oldPrice > product.price
                      ? ` · Eski narx ${formatMoney(product.oldPrice)}`
                      : ""}
                  </small>
                </div>
                <button
                  className="btn ghost sm"
                  type="button"
                  onClick={() => onEditProduct(product)}
                >
                  Tahrir
                </button>
                <button
                  className="btn ghost sm"
                  type="button"
                  onClick={() => onDeleteProduct(product.id)}
                >
                  O‘chirish
                </button>
              </div>
            ))
          ) : (
            <p className="empty">Katalog hozircha bo‘sh. Yangi mahsulot qo‘shing.</p>
          )}
          {draft && (
            <ProductEditor
              draft={draft}
              editing={editing}
              onChange={onDraftChange}
              onImage={onImage}
              onSave={onSaveProduct}
              onCancel={onCancelProduct}
            />
          )}
        </div>
      )}

      {tab === "ords" && (
        <div className="admin-content" id="tOrds">
          {orders.length ? (
            [...orders]
              .sort((a, b) => b.ts - a.ts)
              .map((order) => (
                <div className="adm-it order-item" key={order.id}>
                  <div className="nm">
                    <b>{order.no}</b> {order.name} · {order.phone}
                    <small>
                      {new Date(order.ts).toLocaleString("ru-RU")}
                      {order.address ? ` · 📍 ${order.address}` : ""}
                    </small>
                    {order.items.map((item, index) => (
                      <div className="order-line" key={`${item.name}-${index}`}>
                        {item.name} × {item.qty}
                        {item.price > 0
                          ? ` — ${formatMoney(item.price * item.qty)}`
                          : ""}
                      </div>
                    ))}
                    {order.total > 0 && (
                      <strong className="order-total">
                        {formatMoney(order.total)}
                      </strong>
                    )}
                  </div>
                  <select
                    aria-label={`${order.no} holati`}
                    value={order.status || "Yangi"}
                    onChange={(event) =>
                      onOrderStatus(order.id, event.target.value)
                    }
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                  <button
                    className="btn ghost sm"
                    type="button"
                    onClick={() => onDeleteOrder(order.id)}
                  >
                    O‘chirish
                  </button>
                </div>
              ))
          ) : (
            <p className="empty">Buyurtmalar hozircha yo‘q.</p>
          )}
        </div>
      )}

      {tab === "cust" && (
        <div className="admin-content" id="tCust">
          {Object.values(
            orders.reduce((customers, order) => {
              const phone = order.phone || "Noma’lum";
              const customer = customers[phone] || {
                name: order.name,
                phone,
                count: 0,
                total: 0,
              };
              customer.count += 1;
              customer.total += order.total || 0;
              customers[phone] = customer;
              return customers;
            }, {})
          ).map((customer) => (
            <div className="adm-it" key={customer.phone}>
              <div className="th">👤</div>
              <div className="nm">
                {customer.name} · {customer.phone}
                <small>
                  {customer.count} ta buyurtma ·{" "}
                  {formatMoney(customer.total) || "—"}
                </small>
              </div>
            </div>
          ))}
          {!orders.length && <p className="empty">Mijozlar hozircha yo‘q.</p>}
        </div>
      )}

      {tab === "stock" && (
        <div className="admin-content" id="tStock">
          {products.map((product) => (
            <div className="adm-it" key={product.id}>
              <div className="nm">
                {product.name}
                <small>
                  {product.qty <= 0
                    ? "❌ tugagan"
                    : product.qty <= 5
                    ? "⚠️ kam qoldi"
                    : "✅ yetarli"}
                </small>
              </div>
              <b>{product.qty}</b>
              <input
                aria-label={`${product.name} miqdori`}
                type="number"
                min="1"
                value={stockAmounts[product.id] ?? 1}
                onChange={(event) =>
                  setStockAmounts((previous) => ({
                    ...previous,
                    [product.id]: event.target.value,
                  }))
                }
                style={{ width: 68, padding: 8 }}
              />
              <button
                className="btn ghost sm"
                type="button"
                onClick={() => onStockAdjust(product.id, Number(stockAmounts[product.id] ?? 1))}
              >
                + Kirim
              </button>
              <button
                className="btn ghost sm"
                type="button"
                onClick={() => onStockAdjust(product.id, -Number(stockAmounts[product.id] ?? 1))}
              >
                − Chiqim
              </button>
            </div>
          ))}
          {!products.length && <p className="empty">Omborda mahsulot yo‘q.</p>}
        </div>
      )}

      {tab === "admins" && (
        <div className="admin-content" id="tAdmins">
          <div className="admin-manage-grid">
            <form
              className="admin-create-card"
              onSubmit={(event) => {
                event.preventDefault();
                onCreateAdmin(adminForm);
                setAdminForm({
                  name: "",
                  email: "",
                  phone: "",
                  password: "",
                });
              }}
            >
              <h3>Yangi admin qo‘shish</h3>
              <p>
                {cloudMode
                  ? "Emailga xavfsiz taklif yuboring. Admin parolni o‘zi o‘rnatadi."
                  : "Ism, email, telefon raqam va parol bilan admin hisob yarating."}
              </p>
              <label className="admin-field">
                <span>Admin ismi</span>
                <input
                  type="text"
                  placeholder="Masalan: Azizbek"
                  required
                  value={adminForm.name}
                  onChange={(event) =>
                    setAdminForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="admin-field">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="admin@example.com"
                  required
                  value={adminForm.email}
                  onChange={(event) =>
                    setAdminForm((previous) => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="admin-field">
                <span>Telefon raqami</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="+998 90 123 45 67"
                  required={!cloudMode}
                  value={adminForm.phone}
                  onChange={(event) =>
                    setAdminForm((previous) => ({
                      ...previous,
                      phone: event.target.value,
                    }))
                  }
                />
              </label>
              {!cloudMode && (
                <label className="admin-field">
                  <span>Parol</span>
                  <input
                    type="password"
                    placeholder="Kamida 6 ta belgi"
                    minLength={6}
                    required
                    value={adminForm.password}
                    onChange={(event) =>
                      setAdminForm((previous) => ({
                        ...previous,
                        password: event.target.value,
                      }))
                    }
                  />
                </label>
              )}
              <button className="btn" type="submit">
                {cloudMode ? "Emailga taklif yuborish" : "Admin qo‘shish"}
              </button>
            </form>

            <div className="admin-list-card">
              <h3>Adminlar ro‘yxati</h3>
              {users
                .filter((user) => user.role === "admin")
                .map((admin) => (
                  <div className="adm-it" key={admin.id}>
                    <div className="th">🛡️</div>
                    <div className="nm">
                      {admin.name}
                      <small>{admin.phone || "Telefon ko‘rsatilmagan"}</small>
                    </div>
                    {admin.is_primary ? (
                      <b className="admin-role-badge">ASOSIY ADMIN</b>
                    ) : (
                      <div className="admin-row-actions">
                        <b className="admin-role-badge">ADMIN</b>
                        <button
                          className="btn danger sm"
                          type="button"
                          onClick={() => onDeleteAdmin(admin.id)}
                        >
                          O‘chirish
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {users.some((user) => user.role !== "admin") && (
                <>
                  <h4>Mijozlarni admin qilish</h4>
                  {users
                    .filter((user) => user.role !== "admin")
                    .map((user) => (
                      <div className="adm-it" key={user.id}>
                        <div className="th">👤</div>
                        <div className="nm">
                          {user.name}
                          <small>{user.phone || "Telefon ko‘rsatilmagan"}</small>
                        </div>
                        <button
                          className="btn ghost sm"
                          type="button"
                          onClick={() => onPromoteUser(user.id)}
                        >
                          Admin qilish
                        </button>
                      </div>
                    ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "sets" && (
        <form
          className="admin-content f"
          id="tSets"
          onSubmit={(event) => {
            event.preventDefault();
            onSaveSettings(settingsDraft);
          }}
        >
          {SETTING_FIELDS.map(([key, label]) => (
            <div key={key}>
              <label htmlFor={`setting-${key}`}>{label}</label>
              <input
                id={`setting-${key}`}
                value={settingsDraft[key] || ""}
                onChange={(event) => changeSettings(key, event.target.value)}
              />
            </div>
          ))}
          <button className="btn" type="submit">
            Sozlamalarni saqlash
          </button>
        </form>
      )}
      </main>
    </div>
  );
}
