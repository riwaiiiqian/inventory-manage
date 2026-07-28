package com.example.inventory.record.trade;

import java.time.LocalDateTime;

public class ProductSnapshot {
    private String id;
    private String name;
    private String model;
    private int stock;
    private int warningStock;
    private double costPrice;
    private double salePrice;
    private LocalDateTime latestInboundAt;

    public ProductSnapshot() {
    }

    public ProductSnapshot(String id, String name, String model, int stock, int warningStock, double costPrice, double salePrice) {
        this.id = id;
        this.name = name;
        this.model = model;
        this.stock = stock;
        this.warningStock = warningStock;
        this.costPrice = costPrice;
        this.salePrice = salePrice;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public int getStock() {
        return stock;
    }

    public void setStock(int stock) {
        this.stock = stock;
    }

    public int getWarningStock() {
        return warningStock;
    }

    public void setWarningStock(int warningStock) {
        this.warningStock = warningStock;
    }

    public double getCostPrice() {
        return costPrice;
    }

    public void setCostPrice(double costPrice) {
        this.costPrice = costPrice;
    }

    public double getSalePrice() {
        return salePrice;
    }

    public void setSalePrice(double salePrice) {
        this.salePrice = salePrice;
    }

    public LocalDateTime getLatestInboundAt() {
        return latestInboundAt;
    }

    public void setLatestInboundAt(LocalDateTime latestInboundAt) {
        this.latestInboundAt = latestInboundAt;
    }
}
