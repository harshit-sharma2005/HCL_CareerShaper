package com.rims;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProductRepository extends JpaRepository<Product, Long> {
  Optional<Product> findBySku(String sku);

  List<Product> findByNameContainingIgnoreCaseOrSkuContainingIgnoreCase(String n, String s);
}

interface SupplierRepository extends JpaRepository<Supplier, Long> {}

interface TransactionRepository extends JpaRepository<StockTransaction, Long> {
  List<StockTransaction> findTop10ByOrderByTransactionDateDesc();
}

interface SalesOrderRepository extends JpaRepository<SalesOrder, Long> {}

interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {}

interface UserRepository extends JpaRepository<AppUser, Long> {
  Optional<AppUser> findByEmailIgnoreCase(String email);
}
