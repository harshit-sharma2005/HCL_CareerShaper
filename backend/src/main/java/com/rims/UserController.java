package com.rims;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Login and user administration (ADMIN only, enforced by {@link AccessControl}). */
@RestController
@RequestMapping("/api")
class UserController {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final Sessions sessions;

  UserController(UserRepository u, PasswordEncoder e, Sessions s) {
    users = u;
    encoder = e;
    sessions = s;
  }

  record Login(String email, String password) {}

  @PostMapping("/auth/login")
  Map<String, Object> login(@RequestBody Login l) {
    AppUser u =
        users
            .findByEmailIgnoreCase(Objects.toString(l.email(), ""))
            .filter(x -> encoder.matches(Objects.toString(l.password(), ""), x.password))
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password"));
    return Map.of("token", sessions.issue(u), "user", u);
  }

  @GetMapping("/auth/me")
  AppUser me(HttpServletRequest req) {
    return (AppUser) req.getAttribute("user");
  }

  @PostMapping("/auth/logout")
  void logout(@RequestHeader("Authorization") String auth) {
    sessions.revoke(auth);
  }

  @GetMapping("/users")
  List<AppUser> users() {
    return users.findAll(Sort.by("id"));
  }

  @PostMapping("/users")
  AppUser create(@Valid @RequestBody AppUser u) {
    if (u.password == null || u.password.length() < 6)
      throw new IllegalArgumentException("Password must be at least 6 characters");
    u.id = null;
    u.password = encoder.encode(u.password);
    u.createdDate = LocalDateTime.now();
    return users.save(u);
  }

  @PutMapping("/users/{id}")
  AppUser update(@PathVariable Long id, @Valid @RequestBody AppUser u) {
    AppUser existing =
        users.findById(id).orElseThrow(() -> new NoSuchElementException("User not found"));
    // A blank password on edit means "keep the current one".
    if (u.password == null || u.password.isBlank()) u.password = existing.password;
    else if (u.password.length() < 6)
      throw new IllegalArgumentException("Password must be at least 6 characters");
    else u.password = encoder.encode(u.password);
    u.id = id;
    u.createdDate = existing.createdDate;
    sessions.revokeUser(id); // role changes take effect on next sign-in
    return users.save(u);
  }

  @DeleteMapping("/users/{id}")
  void delete(@PathVariable Long id, HttpServletRequest req) {
    if (((AppUser) req.getAttribute("user")).id.equals(id))
      throw new IllegalArgumentException("You cannot delete your own account");
    sessions.revokeUser(id);
    users.deleteById(id);
  }
}
