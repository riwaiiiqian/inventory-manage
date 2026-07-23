package com.example.inventory.auth.api;

import com.example.inventory.auth.api.dto.LoginRequest;
import com.example.inventory.auth.api.dto.LoginResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final LoginResponse OWNER = new LoginResponse(
            "dev-token-owner",
            "owner",
            "Owner",
            "OWNER"
    );

    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest request) {
        if ("owner".equals(request.getUsername()) && "owner123".equals(request.getPassword())) {
            return OWNER;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
    }

    @GetMapping("/me")
    public LoginResponse me() {
        return OWNER;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout() {
    }
}
