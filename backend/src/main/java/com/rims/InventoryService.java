package com.rims;

import java.util.NoSuchElementException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Single place where stock levels change, so every movement is validated and audited. */
@Service
class InventoryService {
  private final ProductRepository products;
  private final TransactionRepository transactions;

  InventoryService(ProductRepository p, TransactionRepository t) {
    products = p;
    transactions = t;
  }

  Product product(Long id) {
    if (id == null) throw new IllegalArgumentException("Product is required");
    return products.findById(id).orElseThrow(() -> new NoSuchElementException("Product not found"));
  }

  @Transactional
  StockTransaction move(Long productId, String type, int qty, String reference) {
    if (!"IN".equals(type) && !"OUT".equals(type))
      throw new IllegalArgumentException("Movement type must be IN or OUT");
    if (qty <= 0) throw new IllegalArgumentException("Quantity must be greater than zero");
    Product p = product(productId);
    if (type.equals("OUT") && p.quantity < qty)
      throw new IllegalArgumentException(
          "Insufficient stock for " + p.name + ": only " + p.quantity + " units available");
    p.quantity += type.equals("IN") ? qty : -qty;
    products.save(p);
    return transactions.save(new StockTransaction(p.id, p.name, type, qty, reference));
  }
}
