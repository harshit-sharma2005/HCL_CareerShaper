package com.rims;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Epic: Product Catalog Management + Inventory Tracking (stock per location). */
@Entity
class Product {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  /** SKU doubles as the barcode / RFID tag value scanned in the Inventory screen. */
  @NotBlank
  @Column(unique = true, nullable = false)
  String sku;

  @NotBlank
  @Column(nullable = false)
  String name;

  @NotBlank String category;

  @NotNull
  @PositiveOrZero
  BigDecimal price;

  String description;

  /** Warehouse or store that holds this stock, e.g. "Central Warehouse - Delhi". */
  String location;

  @PositiveOrZero int quantity;

  /** Reorder point: at or below this quantity the product raises a low-stock alert. */
  @PositiveOrZero int minStock;

  public Product() {}

  public Product(String s, String n, String c, double p, int q, int m, String d, String l) {
    sku = s;
    name = n;
    category = c;
    price = BigDecimal.valueOf(p);
    quantity = q;
    minStock = m;
    description = d;
    location = l;
  }

  public Long getId() {
    return id;
  }

  public String getSku() {
    return sku;
  }

  public void setSku(String v) {
    sku = v;
  }

  public String getName() {
    return name;
  }

  public void setName(String v) {
    name = v;
  }

  public String getCategory() {
    return category;
  }

  public void setCategory(String v) {
    category = v;
  }

  public BigDecimal getPrice() {
    return price;
  }

  public void setPrice(BigDecimal v) {
    price = v;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String v) {
    description = v;
  }

  public String getLocation() {
    return location;
  }

  public void setLocation(String v) {
    location = v;
  }

  public int getQuantity() {
    return quantity;
  }

  public void setQuantity(int v) {
    quantity = v;
  }

  public int getMinStock() {
    return minStock;
  }

  public void setMinStock(int v) {
    minStock = v;
  }
}

/** Epic: Supplier Management. */
@Entity
class Supplier {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @NotBlank String name;
  String contact;
  @Email String email;
  String phone;

  public Supplier() {}

  public Supplier(String n, String c, String e, String p) {
    name = n;
    contact = c;
    email = e;
    phone = p;
  }

  public Long getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public void setName(String v) {
    name = v;
  }

  public String getContact() {
    return contact;
  }

  public void setContact(String v) {
    contact = v;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String v) {
    email = v;
  }

  public String getPhone() {
    return phone;
  }

  public void setPhone(String v) {
    phone = v;
  }
}

/** Audit trail of every stock movement (manual, barcode scan, sales order, purchase order). */
@Entity
class StockTransaction {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  Long productId;
  String productName;
  String type;
  int quantity;
  String reference;
  LocalDateTime transactionDate;

  public StockTransaction() {}

  public StockTransaction(Long p, String n, String t, int q, String r) {
    productId = p;
    productName = n;
    type = t;
    quantity = q;
    reference = r;
    transactionDate = LocalDateTime.now();
  }

  public Long getId() {
    return id;
  }

  public Long getProductId() {
    return productId;
  }

  public String getProductName() {
    return productName;
  }

  public String getType() {
    return type;
  }

  public int getQuantity() {
    return quantity;
  }

  public String getReference() {
    return reference;
  }

  public LocalDateTime getTransactionDate() {
    return transactionDate;
  }
}

/** Epic: Order Management. Status flow: PLACED -> FULFILLED -> DELIVERED (-> RETURNED). */
@Entity
class SalesOrder {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @NotBlank String customerName;
  @NotNull Long productId;
  String productName;

  @Positive int quantity;

  BigDecimal unitPrice;
  String status;
  LocalDateTime createdDate;
  LocalDateTime updatedDate;

  public SalesOrder() {}

  public Long getId() {
    return id;
  }

  public String getCustomerName() {
    return customerName;
  }

  public void setCustomerName(String v) {
    customerName = v;
  }

  public Long getProductId() {
    return productId;
  }

  public void setProductId(Long v) {
    productId = v;
  }

  public String getProductName() {
    return productName;
  }

  public int getQuantity() {
    return quantity;
  }

  public void setQuantity(int v) {
    quantity = v;
  }

  public BigDecimal getUnitPrice() {
    return unitPrice;
  }

  public BigDecimal getTotal() {
    return unitPrice == null ? BigDecimal.ZERO : unitPrice.multiply(BigDecimal.valueOf(quantity));
  }

  public String getStatus() {
    return status;
  }

  public LocalDateTime getCreatedDate() {
    return createdDate;
  }

  public LocalDateTime getUpdatedDate() {
    return updatedDate;
  }
}

/** Epic: Supplier Management (purchase orders). Status flow: ORDERED -> RECEIVED | CANCELLED. */
@Entity
class PurchaseOrder {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @NotNull Long supplierId;
  String supplierName;
  @NotNull Long productId;
  String productName;

  @Positive int quantity;

  String status;
  LocalDateTime createdDate;
  LocalDateTime updatedDate;

  public PurchaseOrder() {}

  public Long getId() {
    return id;
  }

  public Long getSupplierId() {
    return supplierId;
  }

  public void setSupplierId(Long v) {
    supplierId = v;
  }

  public String getSupplierName() {
    return supplierName;
  }

  public Long getProductId() {
    return productId;
  }

  public void setProductId(Long v) {
    productId = v;
  }

  public String getProductName() {
    return productName;
  }

  public int getQuantity() {
    return quantity;
  }

  public void setQuantity(int v) {
    quantity = v;
  }

  public String getStatus() {
    return status;
  }

  public LocalDateTime getCreatedDate() {
    return createdDate;
  }

  public LocalDateTime getUpdatedDate() {
    return updatedDate;
  }
}

/** Epic: User Management and Access Control. Roles: ADMIN, MANAGER, STAFF. */
@Entity
@Table(name = "app_user")
class AppUser {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @NotBlank String firstName;
  String lastName;

  @NotBlank
  @Email
  @Column(unique = true, nullable = false)
  String email;

  /** BCrypt hash; accepted on input, never serialized back to clients. */
  @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
  String password;

  @NotBlank
  @Pattern(regexp = "ADMIN|MANAGER|STAFF")
  String role;

  LocalDateTime createdDate;

  public AppUser() {}

  public AppUser(String f, String l, String e, String hash, String r) {
    firstName = f;
    lastName = l;
    email = e;
    password = hash;
    role = r;
    createdDate = LocalDateTime.now();
  }

  public Long getId() {
    return id;
  }

  public String getFirstName() {
    return firstName;
  }

  public void setFirstName(String v) {
    firstName = v;
  }

  public String getLastName() {
    return lastName;
  }

  public void setLastName(String v) {
    lastName = v;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String v) {
    email = v;
  }

  public String getPassword() {
    return password;
  }

  public void setPassword(String v) {
    password = v;
  }

  public String getRole() {
    return role;
  }

  public void setRole(String v) {
    role = v;
  }

  public LocalDateTime getCreatedDate() {
    return createdDate;
  }
}
