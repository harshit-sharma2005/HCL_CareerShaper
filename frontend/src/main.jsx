import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  ShoppingCart,
  Truck,
  ClipboardList,
  ArrowLeftRight,
  FileBarChart,
  Users as UsersIcon,
  Menu,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";
import { api, errorText, loadSession, saveSession } from "./api";
import {
  Dashboard,
  Products,
  Inventory,
  Orders,
  Suppliers,
  PurchaseOrders,
  Transactions,
  Reports,
  Users,
} from "./pages";
import Modal from "./Modal";
import "./styles.css";

const NAV = [
  ["Dashboard", LayoutDashboard, Dashboard],
  ["Products", Package, Products],
  ["Inventory", Warehouse, Inventory],
  ["Orders", ShoppingCart, Orders],
  ["Suppliers", Truck, Suppliers],
  ["Purchase Orders", ClipboardList, PurchaseOrders],
  ["Transactions", ArrowLeftRight, Transactions],
  ["Reports", FileBarChart, Reports],
  ["Users", UsersIcon, Users, "ADMIN"],
];

const EMPTY = { products: [], suppliers: [], transactions: [], orders: [], purchaseOrders: [], users: [] };

function getInitialTheme() {
  const saved = localStorage.getItem("rims_theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function App() {
  const [session, setSession] = useState(loadSession);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("rims_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const login = (s) => (saveSession(s), setSession(s));
  const logout = () => {
    // Header passed explicitly: the request interceptor runs after the session is cleared below.
    api.post("/auth/logout", null, { headers: { Authorization: "Bearer " + session?.token } }).catch(() => {});
    saveSession(null);
    setSession(null);
  };
  return session ? (
    <Workspace session={session} logout={logout} theme={theme} toggleTheme={toggleTheme} />
  ) : (
    <Login onLogin={login} theme={theme} toggleTheme={toggleTheme} />
  );
}

function Login({ onLogin, theme, toggleTheme }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", form);
      onLogin(data);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  const demo = [
    ["Admin", "admin@rims.com", "admin123"],
    ["Manager", "manager@rims.com", "manager123"],
    ["Staff", "staff@rims.com", "staff123"],
  ];
  return (
    <div className="login-page">
      <div className="login-topbar">
        <button
          type="button"
          className="theme-toggle-btn"
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          aria-label="Toggle theme"
          onClick={toggleTheme}
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="brand">
          <div className="brandmark">R</div>
          <div>
            <b>RIMS</b>
            <span>Retail Inventory Management System</span>
          </div>
        </div>
        <h2>Sign in</h2>
        <p className="muted">XYZ Retail Corporation · PRG_RIMS_001</p>
        <label>
          Email
          <input type="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>
          Password
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="primary block" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="demo-accounts">
          <span>Demo accounts:</span>
          {demo.map(([r, email, password]) => (
            <button type="button" key={r} className="tag" onClick={() => setForm({ email, password })}>
              {r}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

function Workspace({ session, logout, theme, toggleTheme }) {
  const user = session.user;
  const nav = NAV.filter(([, , , role]) => !role || role === user.role);
  const [page, setPage] = useState("Dashboard");
  const [data, setData] = useState(EMPTY);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [online, setOnline] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const notify = (text, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3500);
  };

  const load = async () => {
    const paths = ["/products", "/suppliers", "/transactions", "/orders", "/purchase-orders"];
    if (user.role === "ADMIN") paths.push("/users");
    try {
      const res = await Promise.all(paths.map((p) => api.get(p)));
      const [products, suppliers, transactions, orders, purchaseOrders, users = { data: [] }] = res;
      setData({
        products: products.data,
        suppliers: suppliers.data,
        transactions: transactions.data,
        orders: orders.data,
        purchaseOrders: purchaseOrders.data,
        users: users.data,
      });
      setOnline(true);
    } catch (e) {
      if (e.response?.status === 401) return logout();
      setOnline(false);
      notify(errorText(e), true);
    }
  };
  useEffect(() => {
    load();
  }, []);

  /** Calls the API, refreshes data and reports the outcome. Returns true on success. */
  const act = async (method, path, payload, message = "Changes saved successfully") => {
    try {
      await api[method](path, payload);
      await load();
      notify(message);
      return true;
    } catch (e) {
      if (e.response?.status === 401) logout();
      notify(errorText(e), true);
      return false;
    }
  };
  const remove = (path, id, label) => {
    if (window.confirm("Delete " + label + "? This cannot be undone.")) act("delete", path + "/" + id, undefined, "Deleted " + label);
  };

  const go = (p) => (setPage(p), setMenuOpen(false));
  const Page = nav.find(([n]) => n === page)?.[2] || Dashboard;
  const props = { data, user, canEdit: user.role !== "STAFF", setModal, act, remove, setPage: go, notify };

  return (
    <div className={"shell" + (menuOpen ? " nav-open" : "")}>
      <aside>
        <div className="brand">
          <div className="brandmark">R</div>
          <div>
            <b>RIMS</b>
            <span>Retail operations</span>
          </div>
        </div>
        <nav>
          {nav.map(([n, I]) => (
            <button className={page === n ? "active" : ""} onClick={() => go(n)} key={n}>
              <I size={18} />
              {n}
            </button>
          ))}
        </nav>
        <div className="side-footer">
          <div className="status">
            <span className={online ? "dot" : "dot off"} />
            {online ? "API connected" : "Backend offline"}
          </div>
          <small>PRG_RIMS_001</small>
        </div>
      </aside>
      <main>
        <header>
          <button className="menu" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu size={20} />
          </button>
          <div>
            <div className="eyebrow">Workspace / {page}</div>
            <h1>{page}</h1>
          </div>
          <div className="header-right">
            <span className="client">XYZ Retail Corporation</span>
            <div className="who">
              <b>
                {user.firstName} {user.lastName}
              </b>
              <span>{user.role}</span>
            </div>
            <div className="avatar">{(user.firstName[0] + (user.lastName || " ")[0]).toUpperCase()}</div>
            <button
              className="icon-btn theme-toggle-btn-header"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-btn" title="Sign out" aria-label="Sign out" onClick={logout}>
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <section className="content">
          <Page {...props} />
        </section>
      </main>
      {modal && <Modal modal={modal} data={data} close={() => setModal(null)} act={act} />}
      {toast && (
        <div className={"toast" + (toast.error ? " error" : "")} role="status">
          {toast.error ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          {toast.text}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
