package com.example.inventory.record.trade;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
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
    private final List<SaleRecord> sales = new ArrayList<SaleRecord>();
    private final List<StockRecord> stockRecords = new ArrayList<StockRecord>();
    private final AtomicInteger orderCounter = new AtomicInteger(1000);
    private final AtomicInteger saleCounter = new AtomicInteger(2000);

    public synchronized PurchaseRecord createPurchase(PurchaseRequest request) {
        validate(request);
        LocalDateTime createdAt = LocalDateTime.now();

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
        product.setLatestInboundAt(createdAt);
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
        purchase.setCreatedAt(createdAt);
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
        List<ProductSnapshot> result = new ArrayList<ProductSnapshot>(products.values());
        Collections.sort(result, new Comparator<ProductSnapshot>() {
            @Override
            public int compare(ProductSnapshot left, ProductSnapshot right) {
                if (left.getLatestInboundAt() == null && right.getLatestInboundAt() == null) {
                    return 0;
                }
                if (left.getLatestInboundAt() == null) {
                    return 1;
                }
                if (right.getLatestInboundAt() == null) {
                    return -1;
                }
                return right.getLatestInboundAt().compareTo(left.getLatestInboundAt());
            }
        });
        return Collections.unmodifiableList(result);
    }

    public synchronized List<PurchaseRecord> purchases() {
        return Collections.unmodifiableList(new ArrayList<PurchaseRecord>(purchases));
    }

    public synchronized PurchasePage purchasePage(int page, int size) {
        int normalizedPage = Math.max(page, 1);
        int normalizedSize = Math.min(Math.max(size, 1), 100);
        int total = purchases.size();
        int fromIndex = Math.min((normalizedPage - 1) * normalizedSize, total);
        int toIndex = Math.min(fromIndex + normalizedSize, total);
        List<PurchaseRecord> items = new ArrayList<PurchaseRecord>(
                purchases.subList(fromIndex, toIndex)
        );
        return new PurchasePage(normalizedPage, normalizedSize, total, items);
    }

    public synchronized SaleRecord createSale(SaleRequest request) {
        validateSale(request);

        ProductSnapshot product = products.get(request.getProductId());
        if (product == null) {
            throw new IllegalArgumentException("product not found");
        }
        if (product.getStock() < request.getQuantity()) {
            throw new IllegalArgumentException("insufficient stock");
        }

        LocalDateTime createdAt = LocalDateTime.now();
        int before = product.getStock();
        int after = before - request.getQuantity();
        double totalAmount = request.getQuantity() * request.getUnitPrice();
        double costAmount = request.getQuantity() * product.getCostPrice();

        product.setStock(after);

        SaleRecord sale = new SaleRecord();
        sale.setOrderNo("SO-" + saleCounter.incrementAndGet());
        sale.setProductId(product.getId());
        sale.setProductName(product.getName());
        sale.setProductModel(product.getModel());
        sale.setCustomerName(cleanText(request.getCustomerName()));
        sale.setQuantity(request.getQuantity());
        sale.setUnitPrice(request.getUnitPrice());
        sale.setTotalAmount(totalAmount);
        sale.setCostAmount(costAmount);
        sale.setGrossProfit(totalAmount - costAmount);
        sale.setNote(cleanText(request.getNote()));
        sale.setCreatedAt(createdAt);
        sales.add(0, sale);

        StockRecord stockRecord = new StockRecord();
        stockRecord.setType("SALE_OUT");
        stockRecord.setProductId(product.getId());
        stockRecord.setProductName(product.getName());
        stockRecord.setProductModel(product.getModel());
        stockRecord.setBeforeQuantity(before);
        stockRecord.setChangeQuantity(-request.getQuantity());
        stockRecord.setAfterQuantity(after);
        stockRecord.setSourceOrderNo(sale.getOrderNo());
        stockRecord.setCreatedAt(createdAt);
        stockRecords.add(0, stockRecord);

        return sale;
    }

    public synchronized List<SaleRecord> sales() {
        return Collections.unmodifiableList(new ArrayList<SaleRecord>(sales));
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

    private void validateSale(SaleRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("sale request is required");
        }
        if (!hasText(request.getProductId())) {
            throw new IllegalArgumentException("productId is required");
        }
        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("quantity must be greater than zero");
        }
        if (request.getUnitPrice() <= 0) {
            throw new IllegalArgumentException("unitPrice must be greater than zero");
        }
    }

    private boolean hasText(String value) {
        return StringUtils.hasText(value);
    }

    private String cleanText(String value) {
        return hasText(value) ? value.trim() : "";
    }
}
