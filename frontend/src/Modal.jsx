import React, { useState } from "react";

const TITLES = {
  product: ["New product", "Edit product"],
  supplier: ["Add supplier", "Edit supplier"],
  transaction: ["Record stock movement"],
  order: ["New sales order"],
  po: ["New purchase order"],
  user: ["Add user", "Edit user"],
};

function Field({ label, children }) {
  return (
    <label>
      {label}
      {children}
    </label>
  );
}

function ProductSelect({ products, value, onChange }) {
  return (
    <select required value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))}>
      <option value="" disabled>
        Select a product
      </option>
      {products.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} ({p.sku}) · {p.quantity} in stock
        </option>
      ))}
    </select>
  );
}

export default function Modal({ modal, data, close, act }) {
  const item = modal.item || {};
  const editing = Boolean(item.id);
  const [f, setF] = useState({ type: "IN", role: "STAFF", ...item, password: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const input = (k, props = {}) => <input value={f[k] ?? ""} onChange={set(k)} {...props} />;
  const locations = [...new Set(data.products.map((p) => p.location).filter(Boolean))];

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const t = modal.type;
    const num = (k) => Number(f[k]);
    const ok =
      t === "product"
        ? await act(editing ? "put" : "post", editing ? "/products/" + item.id : "/products", { ...f, price: num("price"), minStock: num("minStock"), quantity: num("quantity") || 0 })
        : t === "supplier"
          ? await act(editing ? "put" : "post", editing ? "/suppliers/" + item.id : "/suppliers", f)
          : t === "user"
            ? await act(editing ? "put" : "post", editing ? "/users/" + item.id : "/users", f)
            : t === "transaction"
              ? await act("post", "/transactions", { productId: f.productId, type: f.type, quantity: num("quantity"), reference: f.reference }, "Stock movement recorded")
              : t === "order"
                ? await act("post", "/orders", { customerName: f.customerName, productId: f.productId, quantity: num("quantity") }, "Sales order placed")
                : await act("post", "/purchase-orders", { supplierId: num("supplierId"), productId: f.productId, quantity: num("quantity") }, "Purchase order raised");
    setBusy(false);
    if (ok) close();
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <div>
            <h3 id="modal-title">{TITLES[modal.type][editing ? 1 : 0]}</h3>
            <p>Changes are saved to the RIMS database.</p>
          </div>
          <button aria-label="Close" onClick={close}>
            ×
          </button>
        </div>
        <form onSubmit={submit}>
          {modal.type === "product" && (
            <>
              <Field label="Product name">{input("name", { required: true })}</Field>
              <div className="form-row">
                <Field label="SKU / barcode">{input("sku", { required: true })}</Field>
                <Field label="Category">{input("category", { required: true, list: "categories" })}</Field>
              </div>
              <datalist id="categories">
                {[...new Set(data.products.map((p) => p.category))].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <Field label="Location (warehouse / store)">{input("location", { list: "locations", placeholder: "e.g. Central Warehouse - Delhi" })}</Field>
              <datalist id="locations">
                {locations.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
              <div className="form-row">
                <Field label="Price ($)">{input("price", { type: "number", step: "0.01", min: "0", required: true })}</Field>
                <Field label="Reorder point">{input("minStock", { type: "number", min: "0", required: true })}</Field>
              </div>
              {!editing && <Field label="Opening stock">{input("quantity", { type: "number", min: "0", placeholder: "0" })}</Field>}
              <Field label="Description">
                <textarea value={f.description || ""} onChange={set("description")} />
              </Field>
            </>
          )}
          {modal.type === "supplier" && (
            <>
              <Field label="Supplier name">{input("name", { required: true })}</Field>
              <Field label="Contact person">{input("contact")}</Field>
              <Field label="Email">{input("email", { type: "email" })}</Field>
              <Field label="Phone">{input("phone")}</Field>
            </>
          )}
          {modal.type === "transaction" && (
            <>
              <Field label="Product">
                <ProductSelect products={data.products} value={f.productId} onChange={(v) => setF({ ...f, productId: v })} />
              </Field>
              <div className="form-row">
                <Field label="Movement">
                  <select value={f.type} onChange={set("type")}>
                    <option value="IN">Stock in</option>
                    <option value="OUT">Stock out</option>
                  </select>
                </Field>
                <Field label="Quantity">{input("quantity", { type: "number", min: "1", required: true })}</Field>
              </div>
              <Field label="Reference (optional)">{input("reference", { placeholder: "e.g. Cycle count, damaged goods" })}</Field>
            </>
          )}
          {modal.type === "order" && (
            <>
              <Field label="Customer name">{input("customerName", { required: true })}</Field>
              <Field label="Product">
                <ProductSelect products={data.products} value={f.productId} onChange={(v) => setF({ ...f, productId: v })} />
              </Field>
              <Field label="Quantity">{input("quantity", { type: "number", min: "1", required: true })}</Field>
            </>
          )}
          {modal.type === "po" && (
            <>
              <Field label="Supplier">
                <select required value={f.supplierId ?? ""} onChange={set("supplierId")}>
                  <option value="" disabled>
                    Select a supplier
                  </option>
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Product">
                <ProductSelect products={data.products} value={f.productId} onChange={(v) => setF({ ...f, productId: v })} />
              </Field>
              <Field label="Quantity">{input("quantity", { type: "number", min: "1", required: true })}</Field>
            </>
          )}
          {modal.type === "user" && (
            <>
              <div className="form-row">
                <Field label="First name">{input("firstName", { required: true })}</Field>
                <Field label="Last name">{input("lastName")}</Field>
              </div>
              <Field label="Email">{input("email", { type: "email", required: true })}</Field>
              <Field label="Role">
                <select value={f.role} onChange={set("role")}>
                  <option value="ADMIN">Admin: full access incl. users</option>
                  <option value="MANAGER">Manager: all operations</option>
                  <option value="STAFF">Staff: stock movements and orders</option>
                </select>
              </Field>
              <Field label={editing ? "New password (leave blank to keep)" : "Password"}>
                {input("password", { type: "password", minLength: 6, required: !editing, autoComplete: "new-password" })}
              </Field>
            </>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
