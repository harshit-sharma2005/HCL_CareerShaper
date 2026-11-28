package com.rims;

import java.time.LocalDateTime;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Demo data inserted on first start (each table is seeded only while it is empty). */
@Configuration
class SeedData {
  static final String WAREHOUSE = "Central Warehouse - Delhi";
  static final String MUMBAI = "Store #101 - Mumbai";
  static final String BENGALURU = "Store #204 - Bengaluru";

  @Bean
  CommandLineRunner seed(
      ProductRepository p,
      SupplierRepository s,
      UserRepository u,
      SalesOrderRepository so,
      PurchaseOrderRepository po,
      PasswordEncoder encoder) {
    return a -> {
      if (u.count() == 0) {
        u.save(new AppUser("Asha", "Rao", "admin@rims.com", encoder.encode("admin123"), "ADMIN"));
        u.save(
            new AppUser(
                "Vikram", "Singh", "manager@rims.com", encoder.encode("manager123"), "MANAGER"));
        u.save(new AppUser("Neha", "Kapoor", "staff@rims.com", encoder.encode("staff123"), "STAFF"));
      }
      if (p.count() == 0) {
        p.save(
            new Product(
                "SKU-1001",
                "Wireless Headphones",
                "Electronics",
                79.99,
                42,
                10,
                "Noise cancelling over-ear headphones",
                WAREHOUSE));
        p.save(
            new Product(
                "SKU-1002",
                "Cotton T-Shirt",
                "Apparel",
                24.50,
                8,
                12,
                "Everyday organic cotton tee",
                MUMBAI));
        p.save(
            new Product(
                "SKU-1003", "Ceramic Mug", "Home Goods", 14.99, 64, 15, "Stoneware mug, 350ml", BENGALURU));
        p.save(
            new Product(
                "SKU-1004",
                "Smart LED Bulb",
                "Electronics",
                18.00,
                5,
                20,
                "Wi-Fi colour bulb, 9W",
                MUMBAI));
        p.save(
            new Product(
                "SKU-1005", "Denim Jacket", "Apparel", 89.00, 27, 10, "Classic blue denim", WAREHOUSE));
        p.save(
            new Product(
                "SKU-1006",
                "Cushion Cover Set",
                "Home Goods",
                22.75,
                33,
                12,
                "Set of 4 cotton covers",
                BENGALURU));
      }
      if (s.count() == 0) {
        s.save(
            new Supplier(
                "Northstar Wholesale", "Maya Chen", "maya@northstar.example", "+91 98765 43210"));
        s.save(
            new Supplier(
                "Urban Goods Co.", "Arjun Mehta", "arjun@urbangoods.example", "+91 98111 22334"));
        s.save(
            new Supplier(
                "Brightline Electronics", "Ravi Iyer", "ravi@brightline.example", "+91 99001 55667"));
      }
      if (so.count() == 0 && p.count() > 0) {
        Product first = p.findAll().get(0);
        SalesOrder o = new SalesOrder();
        o.customerName = "Rahul Sharma";
        o.productId = first.id;
        o.productName = first.name;
        o.unitPrice = first.price;
        o.quantity = 2;
        o.status = "PLACED";
        o.createdDate = o.updatedDate = LocalDateTime.now();
        so.save(o);
      }
      if (po.count() == 0 && p.count() > 0 && s.count() > 0) {
        Product low = p.findBySku("SKU-1004").orElse(p.findAll().get(0));
        Supplier sup = s.findAll().get(s.findAll().size() - 1);
        PurchaseOrder o = new PurchaseOrder();
        o.supplierId = sup.id;
        o.supplierName = sup.name;
        o.productId = low.id;
        o.productName = low.name;
        o.quantity = 40;
        o.status = "ORDERED";
        o.createdDate = o.updatedDate = LocalDateTime.now();
        po.save(o);
      }
    };
  }
}
