package com.example.inventory.auth.api.dto;

public class LoginResponse {
    private final String token;
    private final String username;
    private final String nickname;
    private final String role;

    public LoginResponse(String token, String username, String nickname, String role) {
        this.token = token;
        this.username = username;
        this.nickname = nickname;
        this.role = role;
    }

    public String getToken() {
        return token;
    }

    public String getUsername() {
        return username;
    }

    public String getNickname() {
        return nickname;
    }

    public String getRole() {
        return role;
    }
}
