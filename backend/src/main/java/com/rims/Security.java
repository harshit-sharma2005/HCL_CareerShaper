package com.rims;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Issued login tokens. */
// shortcut: tokens live in memory, so a backend restart logs everyone out; move to JWT/Spring
// Security if the app runs on more than one instance.
@Component
class Sessions {
  private final Map<String, AppUser> tokens = new ConcurrentHashMap<>();

  String issue(AppUser u) {
    String token = UUID.randomUUID().toString();
    tokens.put(token, u);
    return token;
  }

  AppUser find(String header) {
    return header != null && header.startsWith("Bearer ") ? tokens.get(header.substring(7)) : null;
  }

  void revoke(String header) {
    if (header != null && header.startsWith("Bearer ")) tokens.remove(header.substring(7));
  }

  void revokeUser(Long userId) {
    tokens.values().removeIf(u -> u.id.equals(userId));
  }
}

/**
 * Role-based access control for every /api call.
 *
 * <ul>
 *   <li>ADMIN: everything, including user management
 *   <li>MANAGER: everything except user management
 *   <li>STAFF: read everything; record stock movements and sales orders; cannot change the
 *       catalog, suppliers or purchase orders
 * </ul>
 */
@Component
class AccessControl implements HandlerInterceptor {
  private final Sessions sessions;

  AccessControl(Sessions s) {
    sessions = s;
  }

  @Override
  public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
    String path = req.getRequestURI();
    String method = req.getMethod();
    if (method.equals("OPTIONS") || path.equals("/api/auth/login")) return true;
    AppUser u = sessions.find(req.getHeader("Authorization"));
    if (u == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in");
    if (!allowed(u.role, method, path))
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Your role (" + u.role + ") cannot perform this action");
    req.setAttribute("user", u);
    return true;
  }

  static boolean allowed(String role, String method, String path) {
    if (role.equals("ADMIN")) return true;
    if (path.startsWith("/api/users")) return false;
    if (role.equals("MANAGER") || method.equals("GET")) return true;
    return !(path.startsWith("/api/products")
        || path.startsWith("/api/suppliers")
        || path.startsWith("/api/purchase-orders"));
  }
}

@Configuration
class WebConfig implements WebMvcConfigurer {
  private final AccessControl accessControl;

  WebConfig(AccessControl a) {
    accessControl = a;
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(accessControl).addPathPatterns("/api/**");
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**").allowedOrigins("*").allowedMethods("*");
  }
}
