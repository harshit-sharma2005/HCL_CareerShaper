package com.rims;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

/** Product catalog, inventory, suppliers, stock movements, dashboard and reports. */
@RestController
@RequestMapping("/api")
public class RimsController {
  private final ProductRepository products;
  private final SupplierRepository suppliers;
  private final TransactionRepository transactions;
  private final SalesOrderRepository orders;
  private final InventoryService inventory;

  public RimsController(
      ProductRepository p,
      SupplierRepository s,
      TransactionRepository t,
      SalesOrderRepository o,
      InventoryService i) {
    products = p;
    suppliers = s;
    transactions = t;
    orders = o;
    inventory = i;
  }

  record Movement(Long productId, String type, int quantity, String reference) {}

  // ---------- Product catalog ----------

  @GetMapping("/products")
  List<Product> products(@RequestParam(required = false) String search) {
    return search == null || search.isBlank()
        ? products.findAll(Sort.by("id"))
        : products.findByNameContainingIgnoreCaseOrSkuContainingIgnoreCase(search, search);
  }

  /** Barcode / RFID lookup: scanners send the tag value, which is stored as the SKU. */
  @GetMapping("/products/scan/{code}")
  Product scan(@PathVariable String code) {
    return products
        .findBySku(code.trim())
        .orElseThrow(() -> new NoSuchElementException("No product with barcode " + code));
  }

  @PostMapping("/products")
  Product add(@Valid @RequestBody Product p) {
    p.id = null;
    return products.save(p);
  }

  @PutMapping("/products/{id}")
  Product edit(@PathVariable Long id, @Valid @RequestBody Product p) {
    // Stock only changes through recorded movements, never through a catalog edit.
    p.quantity = inventory.product(id).quantity;
    p.id = id;
    return products.save(p);
  }

  @DeleteMapping("/products/{id}")
  void delete(@PathVariable Long id) {
    products.deleteById(id);
  }

  // ---------- Suppliers ----------

  @GetMapping("/suppliers")
  List<Supplier> suppliers() {
    return suppliers.findAll(Sort.by("id"));
  }

  @PostMapping("/suppliers")
  Supplier addSupplier(@Valid @RequestBody Supplier s) {
    s.id = null;
    return suppliers.save(s);
  }

  @PutMapping("/suppliers/{id}")
  Supplier editSupplier(@PathVariable Long id, @Valid @RequestBody Supplier s) {
    s.id = id;
    return suppliers.save(s);
  }

  @DeleteMapping("/suppliers/{id}")
  void deleteSupplier(@PathVariable Long id) {
    suppliers.deleteById(id);
  }

  // ---------- Stock movements ----------

  @GetMapping("/transactions")
  List<StockTransaction> transactions() {
    return transactions.findAll(Sort.by("id"));
  }

  @PostMapping("/transactions")
  StockTransaction transaction(@RequestBody Movement m) {
    String ref = m.reference() == null || m.reference().isBlank() ? "Manual" : m.reference();
    return inventory.move(m.productId(), m.type(), m.quantity(), ref);
  }

  // ---------- Dashboard & reports ----------

  @GetMapping("/dashboard")
  Map<String, Object> dashboard() {
    List<Product> ps = products.findAll();
    List<SalesOrder> os = orders.findAll();
    long active = os.stream().filter(o -> !o.status.equals("CANCELLED")).count();
    long shipped = active - os.stream().filter(o -> o.status.equals("PLACED")).count();
    return Map.of(
        "totalProducts", ps.size(),
        "totalQuantity", ps.stream().mapToInt(x -> x.quantity).sum(),
        "lowStock", ps.stream().filter(x -> x.quantity <= x.minStock).count(),
        "inventoryValue",
            ps.stream()
                .map(x -> x.price.multiply(BigDecimal.valueOf(x.quantity)))
                .reduce(BigDecimal.ZERO, BigDecimal::add),
        "fulfillmentRate", active == 0 ? 0 : Math.round(shipped * 100.0 / active),
        "recentTransactions", transactions.findTop10ByOrderByTransactionDateDesc());
  }

  /** CSV export used for ERP / accounting integration and spreadsheet analysis. */
  @GetMapping(value = "/reports/inventory.csv", produces = "text/csv")
  String csv() {
    StringBuilder b =
        new StringBuilder("SKU,Name,Category,Location,Price,Quantity,Reorder Point,Status\n");
    products
        .findAll(Sort.by("id"))
        .forEach(
            p ->
                b.append(
                        String.join(
                            ",",
                            p.sku,
                            p.name,
                            p.category,
                            Objects.toString(p.location, ""),
                            String.valueOf(p.price),
                            String.valueOf(p.quantity),
                            String.valueOf(p.minStock),
                            p.quantity <= p.minStock ? "Low" : "Healthy"))
                    .append('\n'));
    return b.toString();
  }
}
