import React, { useState } from "react";
import {
  Package,
  Warehouse,
  Search,
  Plus,
  Download,
  AlertTriangle,
  Trash2,
  Edit3,
  CheckCircle2,
  ArrowLeftRight,
  ScanBarcode,
  ShoppingCart,
  ClipboardList,
  TrendingUp,
  FileBarChart,
} from "lucide-react";
import { api, errorText, money, isLow, when, downloadCsv, SALES_NEXT, PO_NEXT, ACTION_LABEL, STATUS_TONE } from "./api";

const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
const groupSum = (xs, key, f) => xs.reduce((a, x) => ((a[key(x) || "Unassigned"] = (a[key(x) || "Unassigned"] || 0) + f(x)), a), {});
const fulfillmentRate = (orders) => {
  const active = orders.filter((o) => o.status !== "CANCELLED");
  return active.length ? Math.round((active.filter((o) => o.status !== "PLACED").length * 100) / active.length) : 0;
};

function Toolbar({ eyebrow, title, text, children }) {
  return (
    <div className="page-toolbar">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="muted">{text}</p>
      </div>
      <div className="toolbar-actions">{children}</div>
    </div>
  );
}

function Kpi({ label, value, sub, icon, accent }) {
  return (
    <div className="kpi">
      <div className={"kpi-icon " + accent}>{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{sub}</small>
      </div>
    </div>
  );
}

function Bars({ values, format = (v) => v }) {
  const entries = Object.entries(values);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  if (!entries.length) return <Empty>No data yet.</Empty>;
  return (
    <div className="bars">
      {entries.map(([k, v], i) => (
        <div className="bar-row" key={k}>
          <span>{k}</span>
          <div>
            <i style={{ width: Math.max(4, (v / max) * 100) + "%" }} className={"bar b" + (i % 4)} />
          </div>
          <b>{format(v)}</b>
        </div>
      ))}
    </div>
  );
}

function Status({ s }) {
  return <span className={"pill " + (STATUS_TONE[s] || "neutral")}>{s}</span>;
}

function StockPill({ p }) {
  return <span className={"pill " + (isLow(p) ? "danger" : "success")}>{isLow(p) ? "Low stock" : "Healthy"}</span>;
}

function ProductCell({ p }) {
  return (
    <div className="cell-product">
      <div className="product-dot">{p.name[0]}</div>
      <div>
        <b>{p.name}</b>
        <span>{p.sku}</span>
      </div>
    </div>
  );
}

function RowActions({ onEdit, onDelete }) {
  return (
    <div className="actions">
      <button aria-label="Edit" title="Edit" onClick={onEdit}>
        <Edit3 size={15} />
      </button>
      <button aria-label="Delete" title="Delete" onClick={onDelete}>
        <Trash2 size={15} />
      </button>
    </div>
  );
}

/** Buttons for the next allowed statuses of an order. */
function StatusActions({ flow, item, path, act }) {
  return (
    <div className="actions">
      {(flow[item.status] || []).map((s) => (
        <button key={s} className={"chip-btn" + (s === "CANCELLED" ? " subtle" : "")} onClick={() => act("patch", path + "/" + item.id + "?status=" + s, undefined, "Marked " + s.toLowerCase())}>
          {ACTION_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

// ---------------- Dashboard ----------------

export function Dashboard({ data, canEdit, setModal, setPage }) {
  const low = data.products.filter(isLow);
  const open = data.orders.filter((o) => o.status === "PLACED");
  return (
    <>
      <div className="welcome">
        <div>
          <h2>Inventory pulse</h2>
          <p>Real-time stock, orders and replenishment across all locations.</p>
        </div>
        <button className="primary" onClick={() => setModal({ type: "order" })}>
          <Plus size={17} /> New sales order
        </button>
      </div>
      <div className="kpis">
        <Kpi label="Total products" value={data.products.length} sub={sum(data.products, (p) => p.quantity).toLocaleString() + " units on hand"} icon={<Package size={19} />} accent="blue" />
        <Kpi label="Inventory value" value={money(sum(data.products, (p) => p.price * p.quantity))} sub="Current retail value" icon={<span>$</span>} accent="green" />
        <Kpi label="Low stock items" value={low.length} sub={low.length ? "At or below reorder point" : "All levels healthy"} icon={<AlertTriangle size={19} />} accent="amber" />
        <Kpi label="Order fulfillment" value={fulfillmentRate(data.orders) + "%"} sub={open.length + " orders awaiting fulfilment"} icon={<TrendingUp size={19} />} accent="violet" />
      </div>
      <div className="grid-two">
        <div className="panel chart">
          <div className="panel-head">
            <div>
              <h3>Stock by location</h3>
              <p>Units available in each warehouse and store</p>
            </div>
            <button className="ghost" onClick={() => setPage("Inventory")}>
              View inventory
            </button>
          </div>
          <Bars values={groupSum(data.products, (p) => p.location, (p) => p.quantity)} />
        </div>
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Low stock alerts</h3>
              <p>Products at or below their reorder point</p>
            </div>
            <AlertTriangle size={18} className="amber-text" />
          </div>
          {low.length ? (
            <div className="attention-list">
              {low.map((p) => (
                <div className="attention" key={p.id}>
                  <div className="product-dot">{p.name[0]}</div>
                  <div>
                    <b>{p.name}</b>
                    <span>
                      {p.quantity} left · reorder at {p.minStock} · {p.location || "Unassigned"}
                    </span>
                  </div>
                  {canEdit ? (
                    <button className="chip-btn" onClick={() => setModal({ type: "po", item: { productId: p.id } })}>
                      Reorder
                    </button>
                  ) : (
                    <em>Low stock</em>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              <CheckCircle2 size={26} />
              <p>Everything is well stocked</p>
            </div>
          )}
        </div>
      </div>
      <div className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>Recent stock movements</h3>
            <p>Latest inventory transactions</p>
          </div>
          <button className="ghost" onClick={() => setPage("Transactions")}>
            See all
          </button>
        </div>
        <TransactionsTable rows={data.transactions.slice(-5).reverse()} />
      </div>
    </>
  );
}

// ---------------- Product catalog ----------------

export function Products({ data, canEdit, setModal, remove }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(data.products.map((p) => p.category))];
  const ps = data.products.filter(
    (p) => (!category || p.category === category) && (p.name + p.sku + p.category).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <Toolbar eyebrow="Catalog" title="Product catalog" text="Manage products, pricing, categories and reorder points.">
        {canEdit && (
          <button className="primary" onClick={() => setModal({ type: "product" })}>
            <Plus size={17} /> New product
          </button>
        )}
      </Toolbar>
      <div className="panel table-panel">
        <div className="table-tools">
          <div className="search">
            <Search size={17} />
            <input placeholder="Search products or SKU" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className="filter" aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <span className="result-count">{ps.length} products</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>On hand</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {ps.map((p) => (
              <tr key={p.id}>
                <td>
                  <ProductCell p={p} />
                </td>
                <td>
                  <span className="tag">{p.category}</span>
                </td>
                <td>{money(p.price)}</td>
                <td>
                  <b>{p.quantity}</b> units
                </td>
                <td>
                  <StockPill p={p} />
                </td>
                <td>{canEdit && <RowActions onEdit={() => setModal({ type: "product", item: p })} onDelete={() => remove("/products", p.id, p.name)} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ps.length && <Empty>No products match your search.</Empty>}
      </div>
    </>
  );
}

// ---------------- Inventory tracking + barcode/RFID scan ----------------

export function Inventory({ data, setModal, notify }) {
  const [location, setLocation] = useState("");
  const [code, setCode] = useState("");
  const locations = [...new Set(data.products.map((p) => p.location || "Unassigned"))];
  const ps = data.products.filter((p) => !location || (p.location || "Unassigned") === location);
  // USB barcode scanners and RFID readers type the tag value followed by Enter.
  const scan = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    try {
      const { data: p } = await api.get("/products/scan/" + encodeURIComponent(code.trim()));
      setModal({ type: "transaction", item: { productId: p.id, reference: "Barcode scan" } });
      setCode("");
    } catch (err) {
      notify(errorText(err), true);
    }
  };
  return (
    <>
      <Toolbar eyebrow="Stock control" title="Inventory levels" text="Real-time stock across warehouses and stores; record stock in and out.">
        <button className="primary" onClick={() => setModal({ type: "transaction" })}>
          <ArrowLeftRight size={17} /> Record movement
        </button>
      </Toolbar>
      <form className="panel scan-box" onSubmit={scan}>
        <ScanBarcode size={22} />
        <div>
          <b>Scan barcode / RFID tag</b>
          <span>Scan or type a SKU and press Enter to record a movement for that product.</span>
        </div>
        <input placeholder="e.g. SKU-1001" aria-label="Barcode or SKU" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="secondary">Look up</button>
      </form>
      <div className="inventory-cards">
        <div className="mini">
          <span>Healthy stock</span>
          <b>{ps.filter((p) => !isLow(p)).length}</b>
        </div>
        <div className="mini warning">
          <span>Low stock</span>
          <b>{ps.filter(isLow).length}</b>
        </div>
        <div className="mini">
          <span>Total units</span>
          <b>{sum(ps, (p) => p.quantity)}</b>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="table-tools">
          <select className="filter" aria-label="Filter by location" value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="">All locations</option>
            {locations.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <span className="result-count">{ps.length} products</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Location</th>
              <th>Available</th>
              <th>Reorder point</th>
              <th>Stock coverage</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {ps.map((p) => (
              <tr key={p.id}>
                <td>
                  <ProductCell p={p} />
                </td>
                <td>{p.location || "Unassigned"}</td>
                <td>
                  <strong>{p.quantity}</strong> units
                </td>
                <td>{p.minStock} units</td>
                <td>
                  <div className={"progress" + (isLow(p) ? " low" : "")}>
                    <i style={{ width: Math.min(100, (p.quantity / Math.max(1, p.minStock * 2)) * 100) + "%" }} />
                  </div>
                </td>
                <td>
                  <button className="link-btn" onClick={() => setModal({ type: "transaction", item: { productId: p.id } })}>
                    Update stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------------- Sales orders ----------------

export function Orders({ data, setModal, act }) {
  const [status, setStatus] = useState("");
  const os = data.orders.filter((o) => !status || o.status === status);
  return (
    <>
      <Toolbar eyebrow="Order management" title="Sales orders" text="Capture customer orders, fulfil them from stock and track delivery.">
        <button className="primary" onClick={() => setModal({ type: "order" })}>
          <ShoppingCart size={17} /> New order
        </button>
      </Toolbar>
      <div className="panel table-panel">
        <div className="table-tools">
          <select className="filter" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.keys(STATUS_TONE)
              .filter((s) => s !== "ORDERED" && s !== "RECEIVED")
              .map((s) => (
                <option key={s}>{s}</option>
              ))}
          </select>
          <span className="result-count">{os.length} orders</span>
        </div>
        {os.length ? (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Status</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {os.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b>SO-{o.id}</b>
                  </td>
                  <td>{o.customerName}</td>
                  <td>{o.productName}</td>
                  <td>{o.quantity}</td>
                  <td>{money(o.total)}</td>
                  <td>
                    <Status s={o.status} />
                  </td>
                  <td>{when(o.updatedDate)}</td>
                  <td>
                    <StatusActions flow={SALES_NEXT} item={o} path="/orders" act={act} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No sales orders yet.</Empty>
        )}
      </div>
    </>
  );
}

// ---------------- Suppliers ----------------

export function Suppliers({ data, canEdit, setModal, remove }) {
  return (
    <>
      <Toolbar eyebrow="Partners" title="Supplier directory" text="Supplier contacts and delivery performance.">
        {canEdit && (
          <button className="primary" onClick={() => setModal({ type: "supplier" })}>
            <Plus size={17} /> Add supplier
          </button>
        )}
      </Toolbar>
      <div className="supplier-grid">
        {data.suppliers.map((s) => {
          const pos = data.purchaseOrders.filter((po) => po.supplierId === s.id);
          const received = pos.filter((po) => po.status === "RECEIVED");
          const closed = pos.filter((po) => po.status !== "ORDERED").length;
          return (
            <div className="panel supplier" key={s.id}>
              <div className="supplier-top">
                <div className="supplier-logo">
                  {s.name
                    .split(" ")
                    .map((x) => x[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                {canEdit && <RowActions onEdit={() => setModal({ type: "supplier", item: s })} onDelete={() => remove("/suppliers", s.id, s.name)} />}
              </div>
              <h3>{s.name}</h3>
              <p>{s.contact}</p>
              <div className="supplier-info">
                <span>{s.email}</span>
                <span>{s.phone}</span>
              </div>
              <div className="supplier-stats">
                <div>
                  <b>{pos.length}</b>
                  <span>Purchase orders</span>
                </div>
                <div>
                  <b>{sum(received, (po) => po.quantity)}</b>
                  <span>Units received</span>
                </div>
                <div>
                  <b>{closed ? Math.round((received.length * 100) / closed) + "%" : "—"}</b>
                  <span>Delivery rate</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!data.suppliers.length && <Empty>No suppliers yet.</Empty>}
    </>
  );
}

// ---------------- Purchase orders ----------------

export function PurchaseOrders({ data, canEdit, setModal, act }) {
  return (
    <>
      <Toolbar eyebrow="Replenishment" title="Purchase orders" text="Order stock from suppliers; receiving a PO adds the units to inventory.">
        {canEdit && (
          <button className="primary" onClick={() => setModal({ type: "po" })}>
            <ClipboardList size={17} /> New purchase order
          </button>
        )}
      </Toolbar>
      <div className="panel table-panel">
        {data.purchaseOrders.length ? (
          <table>
            <thead>
              <tr>
                <th>PO</th>
                <th>Supplier</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.purchaseOrders.map((po) => (
                <tr key={po.id}>
                  <td>
                    <b>PO-{po.id}</b>
                  </td>
                  <td>{po.supplierName}</td>
                  <td>{po.productName}</td>
                  <td>{po.quantity}</td>
                  <td>
                    <Status s={po.status} />
                  </td>
                  <td>{when(po.updatedDate)}</td>
                  <td>{canEdit && <StatusActions flow={PO_NEXT} item={po} path="/purchase-orders" act={act} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No purchase orders yet.</Empty>
        )}
      </div>
    </>
  );
}

// ---------------- Transactions ----------------

export function Transactions({ data }) {
  return (
    <>
      <Toolbar eyebrow="Audit trail" title="Stock transactions" text="Every stock movement with its source: manual, barcode scan, sales or purchase order." />
      <div className="panel table-panel">
        <TransactionsTable rows={[...data.transactions].reverse()} empty="No stock transactions recorded yet." />
      </div>
    </>
  );
}

function TransactionsTable({ rows, empty = "No recent transactions." }) {
  return rows.length ? (
    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th>Type</th>
          <th>Quantity</th>
          <th>Reference</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t) => (
          <tr key={t.id}>
            <td>
              <b>{t.productName}</b>
            </td>
            <td>
              <span className={"pill " + (t.type === "IN" ? "success" : "neutral")}>{t.type === "IN" ? "Stock in" : "Stock out"}</span>
            </td>
            <td>
              <b>
                {t.type === "IN" ? "+" : "-"}
                {t.quantity}
              </b>{" "}
              units
            </td>
            <td>{t.reference || "Manual"}</td>
            <td>{when(t.transactionDate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  ) : (
    <Empty>{empty}</Empty>
  );
}

// ---------------- Reporting & analytics ----------------

export function Reports({ data }) {
  const ps = data.products;
  const out = sum(data.transactions.filter((t) => t.type === "OUT"), (t) => t.quantity);
  const onHand = sum(ps, (p) => p.quantity);
  const exportInventory = () =>
    downloadCsv(
      "rims-inventory.csv",
      ["SKU", "Name", "Category", "Location", "Price", "Quantity", "Reorder Point", "Status"],
      ps.map((p) => [p.sku, p.name, p.category, p.location, p.price, p.quantity, p.minStock, isLow(p) ? "Low" : "Healthy"]),
    );
  const exportOrders = () =>
    downloadCsv(
      "rims-sales-orders.csv",
      ["Order", "Customer", "Product", "Quantity", "Total", "Status", "Created"],
      data.orders.map((o) => ["SO-" + o.id, o.customerName, o.productName, o.quantity, o.total, o.status, o.createdDate]),
    );
  const exportMovements = () =>
    downloadCsv(
      "rims-stock-movements.csv",
      ["Date", "Product", "Type", "Quantity", "Reference"],
      data.transactions.map((t) => [t.transactionDate, t.productName, t.type, t.quantity, t.reference]),
    );
  return (
    <>
      <Toolbar eyebrow="Insights" title="Reports & analytics" text="Inventory KPIs, sales trends and exports for ERP / accounting systems.">
        <button className="primary" onClick={exportInventory}>
          <Download size={17} /> Export inventory CSV
        </button>
      </Toolbar>
      <div className="kpis">
        <Kpi label="Inventory turnover" value={onHand ? (out / onHand).toFixed(2) + "x" : "—"} sub="Units shipped ÷ units on hand" icon={<TrendingUp size={19} />} accent="blue" />
        <Kpi label="Fulfillment rate" value={fulfillmentRate(data.orders) + "%"} sub="Target 95%" icon={<ShoppingCart size={19} />} accent="violet" />
        <Kpi label="Low stock" value={ps.filter(isLow).length} sub={"of " + ps.length + " products"} icon={<AlertTriangle size={19} />} accent="amber" />
        <Kpi label="Sales value" value={money(sum(data.orders.filter((o) => ["FULFILLED", "DELIVERED"].includes(o.status)), (o) => o.total))} sub="Fulfilled + delivered orders" icon={<span>$</span>} accent="green" />
      </div>
      <div className="grid-two">
        <div className="panel chart">
          <div className="panel-head">
            <div>
              <h3>Inventory value by category</h3>
              <p>Price × units on hand</p>
            </div>
          </div>
          <Bars values={groupSum(ps, (p) => p.category, (p) => p.price * p.quantity)} format={money} />
        </div>
        <div className="panel chart">
          <div className="panel-head">
            <div>
              <h3>Sales by product</h3>
              <p>Units on fulfilled and delivered orders</p>
            </div>
          </div>
          <Bars values={groupSum(data.orders.filter((o) => ["FULFILLED", "DELIVERED"].includes(o.status)), (o) => o.productName, (o) => o.quantity)} />
        </div>
      </div>
      <div className="report-grid">
        {[
          [FileBarChart, "Inventory summary", ps.length + " products, " + onHand + " units across " + new Set(ps.map((p) => p.location)).size + " locations.", exportInventory],
          [ShoppingCart, "Sales orders", data.orders.length + " orders with status, value and dates.", exportOrders],
          [Warehouse, "Stock movements", data.transactions.length + " audited stock-in / stock-out records.", exportMovements],
        ].map(([Icon, title, text, fn]) => (
          <div className="panel report-card" key={title}>
            <Icon size={22} />
            <h3>{title}</h3>
            <p>{text}</p>
            <button className="link-btn" onClick={fn}>
              Download CSV
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

// ---------------- User management (ADMIN) ----------------

export function Users({ data, user, setModal, remove }) {
  return (
    <>
      <Toolbar eyebrow="Access control" title="Users & roles" text="Admins manage everything; managers run operations; staff record stock and orders.">
        <button className="primary" onClick={() => setModal({ type: "user" })}>
          <Plus size={17} /> Add user
        </button>
      </Toolbar>
      <div className="panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>
                    {u.firstName} {u.lastName}
                  </b>
                </td>
                <td>{u.email}</td>
                <td>
                  <span className={"pill " + (u.role === "ADMIN" ? "info" : u.role === "MANAGER" ? "success" : "neutral")}>{u.role}</span>
                </td>
                <td>{when(u.createdDate)}</td>
                <td>{u.id !== user.id && <RowActions onEdit={() => setModal({ type: "user", item: u })} onDelete={() => remove("/users", u.id, u.email)} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
