package com.example.inventory.record.trade;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class PurchaseService {
    private final Map<String, ProductSnapshot> products = new LinkedHashMap<String, ProductSnapshot>();
    private final List<PurchaseRecord> purchases = new ArrayList<PurchaseRecord>();
    private final List<StockRecord> stockRecords = new ArrayList<StockRecord>();
    private final AtomicInteger orderCounter = new AtomicInteger(1000);

    public synchronized PurchaseRecord createPurchase(PurchaseRequest request) {
        validate(request);

        ProductSnapshot product = products.get(request.getProductId());
        if (product == null) {
            product = new ProductSnapshot(
                    request.getProductId(),
                    request.getProductName(),
                    cleanText(request.getProductModel()),
                    0,
                    5,
                    request.getUnitCost(),
                    request.getUnitCost() * 1.25
            );
            products.put(product.getId(), product);
        }

        int before = product.getStock();
        int after = before + request.getQuantity();
        product.setStock(after);
        product.setCostPrice(request.getUnitCost());
        if (hasText(request.getProductModel())) {
            product.setModel(cleanText(request.getProductModel()));
        }

        PurchaseRecord purchase = new PurchaseRecord();
        purchase.setOrderNo("PO-" + orderCounter.incrementAndGet());
        purchase.setProductId(product.getId());
        purchase.setProductName(product.getName());
        purchase.setProductModel(hasText(request.getProductModel()) ? cleanText(request.getProductModel()) : product.getModel());
        purchase.setSupplierName(hasText(request.getSupplierName()) ? request.getSupplierName() : "默认供应商");
        purchase.setQuantity(request.getQuantity());
        purchase.setUnitCost(request.getUnitCost());
        purchase.setTotalAmount(request.getQuantity() * request.getUnitCost());
        purchase.setNote(request.getNote());
        purchase.setCreatedAt(LocalDateTime.now());
        purchases.add(0, purchase);

        StockRecord stockRecord = new StockRecord();
        stockRecord.setType("PURCHASE_IN");
        stockRecord.setProductId(product.getId());
        stockRecord.setProductName(product.getName());
        stockRecord.setProductModel(hasText(request.getProductModel()) ? cleanText(request.getProductModel()) : product.getModel());
        stockRecord.setBeforeQuantity(before);
        stockRecord.setChangeQuantity(request.getQuantity());
        stockRecord.setAfterQuantity(after);
        stockRecord.setSourceOrderNo(purchase.getOrderNo());
        stockRecord.setCreatedAt(purchase.getCreatedAt());
        stockRecords.add(0, stockRecord);

        return purchase;
    }

    public synchronized List<ProductSnapshot> products() {
        return Collections.unmodifiableList(new ArrayList<ProductSnapshot>(products.values()));
    }

    public synchronized List<PurchaseRecord> purchases() {
        return Collections.unmodifiableList(new ArrayList<PurchaseRecord>(purchases));
    }

    public synchronized List<StockRecord> stockRecords() {
        return Collections.unmodifiableList(new ArrayList<StockRecord>(stockRecords));
    }

    private void validate(PurchaseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("purchase request is required");
        }
        if (!hasText(request.getProductId())) {
            throw new IllegalArgumentException("productId is required");
        }
        if (!hasText(request.getProductName())) {
            throw new IllegalArgumentException("productName is required");
        }
        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("quantity must be greater than zero");
        }
        if (request.getUnitCost() < 0) {
            throw new IllegalArgumentException("unitCost cannot be negative");
        }
    }

    private boolean hasText(String value) {
        return StringUtils.hasText(value);
    }

    private String cleanText(String value) {
        return hasText(value) ? value.trim() : "";
    }
}
