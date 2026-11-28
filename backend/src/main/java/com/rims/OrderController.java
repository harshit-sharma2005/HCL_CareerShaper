package com.rims;

import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Sales orders (customer fulfilment) and purchase orders (supplier replenishment). */
@RestController
@RequestMapping("/api")
class OrderController {
  /** Allowed status transitions; anything else is rejected with 400. */
  static final Map<String, Set<String>> SALES_FLOW =
      Map.of(
          "PLACED", Set.of("FULFILLED", "CANCELLED"),
          "FULFILLED", Set.of("DELIVERED"),
          "DELIVERED", Set.of("RETURNED"));

  static final Map<String, Set<String>> PURCHASE_FLOW =
      Map.of("ORDERED", Set.of("RECEIVED", "CANCELLED"));

  private final SalesOrderRepository orders;
  private final PurchaseOrderRepository purchases;
  private final SupplierRepository suppliers;
  private final InventoryService inventory;

  OrderController(
      SalesOrderRepository o,
      PurchaseOrderRepository po,
      SupplierRepository s,
      InventoryService i) {
    orders = o;
    purchases = po;
    suppliers = s;
    inventory = i;
  }

  static void checkTransition(Map<String, Set<String>> flow, String from, String to) {
    if (!flow.getOrDefault(from, Set.of()).contains(to))
      throw new IllegalArgumentException("Cannot change status from " + from + " to " + to);
  }

  // ---------- Sales orders ----------

  @GetMapping("/orders")
  List<SalesOrder> orders() {
    return orders.findAll(Sort.by(Sort.Direction.DESC, "id"));
  }

  @PostMapping("/orders")
  SalesOrder placeOrder(@Valid @RequestBody SalesOrder o) {
    Product p = inventory.product(o.productId);
    o.id = null;
    o.productName = p.name;
    o.unitPrice = p.price;
    o.status = "PLACED";
    o.createdDate = o.updatedDate = LocalDateTime.now();
    return orders.save(o);
  }

  @PatchMapping("/orders/{id}")
  @Transactional
  SalesOrder updateOrder(@PathVariable Long id, @RequestParam String status) {
    SalesOrder o =
        orders.findById(id).orElseThrow(() -> new NoSuchElementException("Order not found"));
    checkTransition(SALES_FLOW, o.status, status);
    // Fulfilment allocates (removes) stock; a return puts it back on the shelf.
    if (status.equals("FULFILLED")) inventory.move(o.productId, "OUT", o.quantity, "SO-" + o.id);
    if (status.equals("RETURNED")) inventory.move(o.productId, "IN", o.quantity, "Return SO-" + o.id);
    o.status = status;
    o.updatedDate = LocalDateTime.now();
    return orders.save(o);
  }

  // ---------- Purchase orders ----------

  @GetMapping("/purchase-orders")
  List<PurchaseOrder> purchaseOrders() {
    return purchases.findAll(Sort.by(Sort.Direction.DESC, "id"));
  }

  @PostMapping("/purchase-orders")
  PurchaseOrder raisePurchaseOrder(@Valid @RequestBody PurchaseOrder po) {
    Supplier s =
        suppliers
            .findById(po.supplierId)
            .orElseThrow(() -> new NoSuchElementException("Supplier not found"));
    po.id = null;
    po.supplierName = s.name;
    po.productName = inventory.product(po.productId).name;
    po.status = "ORDERED";
    po.createdDate = po.updatedDate = LocalDateTime.now();
    return purchases.save(po);
  }

  @PatchMapping("/purchase-orders/{id}")
  @Transactional
  PurchaseOrder updatePurchaseOrder(@PathVariable Long id, @RequestParam String status) {
    PurchaseOrder po =
        purchases
            .findById(id)
            .orElseThrow(() -> new NoSuchElementException("Purchase order not found"));
    checkTransition(PURCHASE_FLOW, po.status, status);
    if (status.equals("RECEIVED")) inventory.move(po.productId, "IN", po.quantity, "PO-" + po.id);
    po.status = status;
    po.updatedDate = LocalDateTime.now();
    return purchases.save(po);
  }
}
