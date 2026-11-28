package com.rims;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:rims-test;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class RimsApplicationTests {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  String login(String email, String password) throws Exception {
    String body =
        mvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.password").doesNotExist())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return "Bearer " + json.readTree(body).get("token").asText();
  }

  JsonNode send(String token, String method, String url, String body, int expected)
      throws Exception {
    var req = request(org.springframework.http.HttpMethod.valueOf(method), url)
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON);
    if (body != null) req.content(body);
    String res =
        mvc.perform(req).andExpect(status().is(expected)).andReturn().getResponse()
            .getContentAsString();
    return res.isEmpty() ? null : json.readTree(res);
  }

  int stockOf(String token, String sku) throws Exception {
    return send(token, "GET", "/api/products/scan/" + sku, null, 200).get("quantity").asInt();
  }

  @Test
  void rejectsAnonymousAndBadPassword() throws Exception {
    mvc.perform(get("/api/products")).andExpect(status().isUnauthorized());
    mvc.perform(
            post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@rims.com\",\"password\":\"wrong\"}"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void roleBasedAccessControl() throws Exception {
    String staff = login("staff@rims.com", "staff123");
    String manager = login("manager@rims.com", "manager123");
    send(staff, "GET", "/api/products", null, 200);
    send(staff, "DELETE", "/api/products/1", null, 403);
    send(staff, "GET", "/api/users", null, 403);
    send(manager, "GET", "/api/users", null, 403);
    send(login("admin@rims.com", "admin123"), "GET", "/api/users", null, 200);
  }

  @Test
  void salesOrderFulfilmentDeductsStockAndBlocksOverselling() throws Exception {
    String t = login("manager@rims.com", "manager123");
    long id = send(t, "GET", "/api/products/scan/SKU-1005", null, 200).get("id").asLong();
    int before = stockOf(t, "SKU-1005");

    JsonNode tooBig =
        send(t, "POST", "/api/orders",
            "{\"customerName\":\"Test\",\"productId\":" + id + ",\"quantity\":" + (before + 1) + "}",
            200);
    JsonNode err =
        send(t, "PATCH", "/api/orders/" + tooBig.get("id") + "?status=FULFILLED", null, 400);
    assert err.get("message").asText().contains("Insufficient stock");
    assert stockOf(t, "SKU-1005") == before;

    JsonNode ok =
        send(t, "POST", "/api/orders",
            "{\"customerName\":\"Test\",\"productId\":" + id + ",\"quantity\":3}", 200);
    send(t, "PATCH", "/api/orders/" + ok.get("id") + "?status=FULFILLED", null, 200);
    assert stockOf(t, "SKU-1005") == before - 3;
    send(t, "PATCH", "/api/orders/" + ok.get("id") + "?status=CANCELLED", null, 400);
  }

  @Test
  void receivingPurchaseOrderAddsStock() throws Exception {
    String t = login("manager@rims.com", "manager123");
    long id = send(t, "GET", "/api/products/scan/SKU-1006", null, 200).get("id").asLong();
    int before = stockOf(t, "SKU-1006");
    JsonNode po =
        send(t, "POST", "/api/purchase-orders",
            "{\"supplierId\":1,\"productId\":" + id + ",\"quantity\":25}", 200);
    send(t, "PATCH", "/api/purchase-orders/" + po.get("id") + "?status=RECEIVED", null, 200);
    assert stockOf(t, "SKU-1006") == before + 25;
  }

  @Test
  void catalogEditCannotChangeStockAndValidatesInput() throws Exception {
    String t = login("admin@rims.com", "admin123");
    JsonNode p = send(t, "GET", "/api/products/scan/SKU-1003", null, 200);
    ((com.fasterxml.jackson.databind.node.ObjectNode) p).put("quantity", 9999);
    send(t, "PUT", "/api/products/" + p.get("id"), p.toString(), 200);
    assert stockOf(t, "SKU-1003") != 9999;
    send(t, "POST", "/api/products", "{\"sku\":\"\",\"name\":\"x\",\"price\":-1}", 400);
  }
}
