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
    private final AtomicInteger adjustmentCounter = new AtomicInteger(3000);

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

    public synchronized PurchaseRecord updatePurchaseAmount(AmountUpdateRequest request) {
        validateAmountUpdate(request);

        PurchaseRecord purchase = findPurchase(request.getOrderNo());
        if (purchase == null) {
            throw new IllegalArgumentException("purchase record not found");
        }

        return updatePurchaseDetails(request.getOrderNo(), detailRequest(
                purchase.getProductName(),
                purchase.getProductModel(),
                purchase.getQuantity(),
                request.getUnitAmount(),
                purchase.getSupplierName(),
                purchase.getNote()
        ));
    }

    public synchronized PurchaseRecord updatePurchaseDetails(
            String orderNo,
            TradeDetailUpdateRequest request
    ) {
        validateDetailUpdate(request);

        PurchaseRecord purchase = findPurchase(orderNo);
        if (purchase == null) {
            throw new IllegalArgumentException("purchase record not found");
        }
        validateProjectedStock(orderNo, purchase.getProductId(), request.getQuantity());

        purchase.setProductName(cleanText(request.getProductName()));
        purchase.setProductModel(cleanText(request.getProductModel()));
        purchase.setQuantity(request.getQuantity());
        purchase.setUnitCost(request.getUnitAmount());
        purchase.setTotalAmount(request.getQuantity() * request.getUnitAmount());
        purchase.setSupplierName(cleanText(request.getPartnerName()));
        purchase.setNote(cleanText(request.getNote()));
        updateProductIdentity(
                purchase.getProductId(),
                purchase.getProductName(),
                purchase.getProductModel()
        );
        rebuildInventory();
        return purchase;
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

    public synchronized SaleRecord updateSaleAmount(AmountUpdateRequest request) {
        validateAmountUpdate(request);

        SaleRecord sale = findSale(request.getOrderNo());
        if (sale == null) {
            throw new IllegalArgumentException("sale record not found");
        }

        return updateSaleDetails(request.getOrderNo(), detailRequest(
                sale.getProductName(),
                sale.getProductModel(),
                sale.getQuantity(),
                request.getUnitAmount(),
                sale.getCustomerName(),
                sale.getNote()
        ));
    }

    public synchronized SaleRecord updateSaleDetails(
            String orderNo,
            TradeDetailUpdateRequest request
    ) {
        validateDetailUpdate(request);

        SaleRecord sale = findSale(orderNo);
        if (sale == null) {
            throw new IllegalArgumentException("sale record not found");
        }
        if (!products.containsKey(sale.getProductId())) {
            throw new IllegalArgumentException("product not found");
        }
        validateProjectedStock(orderNo, sale.getProductId(), -request.getQuantity());

        sale.setProductName(cleanText(request.getProductName()));
        sale.setProductModel(cleanText(request.getProductModel()));
        sale.setQuantity(request.getQuantity());
        sale.setUnitPrice(request.getUnitAmount());
        sale.setTotalAmount(request.getQuantity() * request.getUnitAmount());
        sale.setCustomerName(cleanText(request.getPartnerName()));
        sale.setNote(cleanText(request.getNote()));
        updateProductIdentity(
                sale.getProductId(),
                sale.getProductName(),
                sale.getProductModel()
        );
        rebuildInventory();
        return sale;
    }

    public synchronized List<SaleRecord> sales() {
        return Collections.unmodifiableList(new ArrayList<SaleRecord>(sales));
    }

    public synchronized List<StockRecord> stockRecords() {
        return Collections.unmodifiableList(new ArrayList<StockRecord>(stockRecords));
    }

    public synchronized StockRecord adjustStock(StockAdjustmentRequest request) {
        validateAdjustment(request);

        ProductSnapshot product = products.get(request.getProductId());
        if (product == null) {
            throw new IllegalArgumentException("product not found");
        }

        int before = product.getStock();
        int after = before + request.getQuantityDelta();
        if (after < 0) {
            throw new IllegalArgumentException("stock cannot be negative");
        }

        product.setStock(after);

        StockRecord stockRecord = new StockRecord();
        stockRecord.setType("STOCK_ADJUST");
        stockRecord.setProductId(product.getId());
        stockRecord.setProductName(product.getName());
        stockRecord.setProductModel(product.getModel());
        stockRecord.setBeforeQuantity(before);
        stockRecord.setChangeQuantity(request.getQuantityDelta());
        stockRecord.setAfterQuantity(after);
        stockRecord.setSourceOrderNo("ADJ-" + adjustmentCounter.incrementAndGet());
        stockRecord.setReason(cleanText(request.getReason()));
        stockRecord.setCreatedAt(LocalDateTime.now());
        stockRecords.add(0, stockRecord);

        return stockRecord;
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

    private void validateAdjustment(StockAdjustmentRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("stock adjustment request is required");
        }
        if (!hasText(request.getProductId())) {
            throw new IllegalArgumentException("productId is required");
        }
        if (request.getQuantityDelta() == 0) {
            throw new IllegalArgumentException("quantityDelta cannot be zero");
        }
        if (!hasText(request.getReason())) {
            throw new IllegalArgumentException("reason is required");
        }
    }

    private void validateAmountUpdate(AmountUpdateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("amount update request is required");
        }
        if (!hasText(request.getOrderNo())) {
            throw new IllegalArgumentException("orderNo is required");
        }
        if (request.getUnitAmount() <= 0) {
            throw new IllegalArgumentException("unitAmount must be greater than zero");
        }
    }

    private void validateDetailUpdate(TradeDetailUpdateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("trade detail update request is required");
        }
        if (!hasText(request.getProductName())) {
            throw new IllegalArgumentException("productName is required");
        }
        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("quantity must be greater than zero");
        }
        if (request.getUnitAmount() <= 0) {
            throw new IllegalArgumentException("unitAmount must be greater than zero");
        }
    }

    private TradeDetailUpdateRequest detailRequest(
            String productName,
            String productModel,
            int quantity,
            double unitAmount,
            String partnerName,
            String note
    ) {
        TradeDetailUpdateRequest request = new TradeDetailUpdateRequest();
        request.setProductName(productName);
        request.setProductModel(productModel);
        request.setQuantity(quantity);
        request.setUnitAmount(unitAmount);
        request.setPartnerName(partnerName);
        request.setNote(note);
        return request;
    }

    private PurchaseRecord findPurchase(String orderNo) {
        for (PurchaseRecord purchase : purchases) {
            if (orderNo.equals(purchase.getOrderNo())) {
                return purchase;
            }
        }
        return null;
    }

    private SaleRecord findSale(String orderNo) {
        for (SaleRecord sale : sales) {
            if (orderNo.equals(sale.getOrderNo())) {
                return sale;
            }
        }
        return null;
    }

    private void rebuildInventory() {
        for (ProductSnapshot product : products.values()) {
            PurchaseRecord latestPurchase = latestPurchase(product.getId());
            if (latestPurchase != null) {
                product.setCostPrice(latestPurchase.getUnitCost());
                product.setLatestInboundAt(latestPurchase.getCreatedAt());
            }
            product.setStock(0);
        }

        for (PurchaseRecord purchase : purchases) {
            StockRecord record = findStockRecord(purchase.getOrderNo());
            if (record != null) {
                record.setProductId(purchase.getProductId());
                record.setProductName(purchase.getProductName());
                record.setProductModel(purchase.getProductModel());
                record.setChangeQuantity(purchase.getQuantity());
            }
        }
        for (SaleRecord sale : sales) {
            StockRecord record = findStockRecord(sale.getOrderNo());
            if (record != null) {
                record.setProductId(sale.getProductId());
                record.setProductName(sale.getProductName());
                record.setProductModel(sale.getProductModel());
                record.setChangeQuantity(-sale.getQuantity());
            }
        }

        for (StockRecord record : stockRecords) {
            ProductSnapshot product = products.get(record.getProductId());
            if (product != null && "STOCK_ADJUST".equals(record.getType())) {
                record.setProductName(product.getName());
                record.setProductModel(product.getModel());
            }
        }

        Collections.sort(stockRecords, stockRecordComparator());

        Map<String, Integer> runningStock = new LinkedHashMap<String, Integer>();
        for (StockRecord record : stockRecords) {
            int before = runningStock.containsKey(record.getProductId())
                    ? runningStock.get(record.getProductId()) : 0;
            int after = before + record.getChangeQuantity();
            record.setBeforeQuantity(before);
            record.setAfterQuantity(after);
            runningStock.put(record.getProductId(), after);
        }

        for (ProductSnapshot product : products.values()) {
            int stock = runningStock.containsKey(product.getId())
                    ? runningStock.get(product.getId()) : 0;
            if (stock < 0) {
                throw new IllegalArgumentException("stock cannot be negative");
            }
            product.setStock(stock);
        }

        for (SaleRecord sale : sales) {
            ProductSnapshot product = products.get(sale.getProductId());
            if (product != null) {
                sale.setCostAmount(sale.getQuantity() * product.getCostPrice());
                sale.setGrossProfit(sale.getTotalAmount() - sale.getCostAmount());
            }
        }

        Collections.sort(stockRecords, stockRecordComparator().reversed());
    }

    private void updateProductIdentity(String productId, String name, String model) {
        ProductSnapshot product = products.get(productId);
        if (product != null) {
            product.setName(name);
            product.setModel(model);
        }
        for (PurchaseRecord purchase : purchases) {
            if (productId.equals(purchase.getProductId())) {
                purchase.setProductName(name);
                purchase.setProductModel(model);
            }
        }
        for (SaleRecord sale : sales) {
            if (productId.equals(sale.getProductId())) {
                sale.setProductName(name);
                sale.setProductModel(model);
            }
        }
        for (StockRecord record : stockRecords) {
            if (productId.equals(record.getProductId())) {
                record.setProductName(name);
                record.setProductModel(model);
            }
        }
    }

    private void validateProjectedStock(String orderNo, String productId, int updatedChange) {
        List<StockRecord> orderedRecords = new ArrayList<StockRecord>(stockRecords);
        Collections.sort(orderedRecords, stockRecordComparator());

        Map<String, Integer> runningStock = new LinkedHashMap<String, Integer>();
        for (StockRecord record : orderedRecords) {
            int change = orderNo.equals(record.getSourceOrderNo())
                    ? updatedChange : record.getChangeQuantity();
            int before = runningStock.containsKey(record.getProductId())
                    ? runningStock.get(record.getProductId()) : 0;
            int after = before + change;
            if (productId.equals(record.getProductId()) && after < 0) {
                throw new IllegalArgumentException("stock cannot be negative");
            }
            runningStock.put(record.getProductId(), after);
        }
    }

    private Comparator<StockRecord> stockRecordComparator() {
        return new Comparator<StockRecord>() {
            @Override
            public int compare(StockRecord left, StockRecord right) {
                int createdAtComparison = left.getCreatedAt().compareTo(right.getCreatedAt());
                if (createdAtComparison != 0) {
                    return createdAtComparison;
                }
                int leftPriority = movementPriority(left.getType());
                int rightPriority = movementPriority(right.getType());
                if (leftPriority != rightPriority) {
                    return leftPriority - rightPriority;
                }
                return left.getSourceOrderNo().compareTo(right.getSourceOrderNo());
            }
        };
    }

    private int movementPriority(String type) {
        if ("PURCHASE_IN".equals(type)) {
            return 1;
        }
        if ("SALE_OUT".equals(type)) {
            return 2;
        }
        return 3;
    }

    private PurchaseRecord latestPurchase(String productId) {
        PurchaseRecord latestPurchase = null;
        for (PurchaseRecord purchase : purchases) {
            if (!productId.equals(purchase.getProductId())) {
                continue;
            }
            if (latestPurchase == null
                    || purchase.getCreatedAt().isAfter(latestPurchase.getCreatedAt())) {
                latestPurchase = purchase;
            }
        }
        return latestPurchase;
    }

    private StockRecord findStockRecord(String sourceOrderNo) {
        for (StockRecord record : stockRecords) {
            if (sourceOrderNo.equals(record.getSourceOrderNo())) {
                return record;
            }
        }
        return null;
    }

    private boolean hasText(String value) {
        return StringUtils.hasText(value);
    }

    private String cleanText(String value) {
        return hasText(value) ? value.trim() : "";
    }
}
