package com.example.inventory.record.api;

import com.example.inventory.record.trade.PurchaseRecord;
import com.example.inventory.record.trade.PurchasePage;
import com.example.inventory.record.trade.PurchaseRequest;
import com.example.inventory.record.trade.PurchaseService;
import com.example.inventory.record.trade.ProductSnapshot;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@CrossOrigin
@RestController
@RequestMapping("/api/trade")
public class TradeController {
    private final PurchaseService purchaseService;

    public TradeController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        List<ProductSnapshot> products = purchaseService.products();
        List<PurchaseRecord> purchases = purchaseService.purchases();
        int totalStock = 0;
        double inventoryValue = 0;
        for (ProductSnapshot product : products) {
            totalStock += product.getStock();
            inventoryValue += product.getStock() * product.getCostPrice();
        }

        return ResponseData.map(
                "cards", ResponseData.list(
                        ResponseData.map("label", "库存金额", "value", "¥" + Math.round(inventoryValue), "trend", "实时"),
                        ResponseData.map("label", "今日销售", "value", "¥0", "trend", "待接入"),
                        ResponseData.map("label", "总库存", "value", String.valueOf(totalStock), "trend", products.size() + " 个商品"),
                        ResponseData.map("label", "采购记录", "value", String.valueOf(purchases.size()), "trend", "已入库")
                ),
                "recentRecords", recentPurchaseRecords(purchases)
        );
    }

    @GetMapping("/products")
    public List<ProductSnapshot> products() {
        return purchaseService.products();
    }

    @GetMapping("/purchases")
    public PurchasePage purchases(
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        return purchaseService.purchasePage(page, size);
    }

    @PostMapping("/purchases")
    public PurchaseRecord createPurchase(@RequestBody PurchaseRequest request) {
        return purchaseService.createPurchase(request);
    }

    @GetMapping("/stock-records")
    public List<?> stockRecords() {
        return purchaseService.stockRecords();
    }

    private List<Map<String, Object>> recentPurchaseRecords(List<PurchaseRecord> purchases) {
        List<Map<String, Object>> records = new ArrayList<Map<String, Object>>();
        for (PurchaseRecord purchase : purchases) {
            records.add(ResponseData.map(
                    "title", joinTitle(purchase.getProductName(), purchase.getProductModel()),
                    "type", "采购入库",
                    "amount", "¥" + Math.round(purchase.getTotalAmount()),
                    "time", purchase.getCreatedAt() == null ? "" : purchase.getCreatedAt().toString()
            ));
            if (records.size() >= 5) {
                break;
            }
        }
        return records;
    }

    private String joinTitle(String productName, String productModel) {
        if (productModel == null || productModel.trim().isEmpty()) {
            return productName;
        }
        return productName + " " + productModel;
    }
}
