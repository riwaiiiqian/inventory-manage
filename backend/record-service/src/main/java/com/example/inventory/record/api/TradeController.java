package com.example.inventory.record.api;

import com.example.inventory.record.trade.PurchaseRecord;
import com.example.inventory.record.trade.PurchasePage;
import com.example.inventory.record.trade.PurchaseRequest;
import com.example.inventory.record.trade.PurchaseService;
import com.example.inventory.record.trade.ProductSnapshot;
import com.example.inventory.record.trade.SaleRecord;
import com.example.inventory.record.trade.SaleRequest;
import com.example.inventory.record.trade.StockAdjustmentRequest;
import com.example.inventory.record.trade.StockRecord;
import com.example.inventory.record.trade.AmountUpdateRequest;
import com.example.inventory.record.trade.TradeDetailUpdateRequest;
import java.util.ArrayList;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
        List<SaleRecord> sales = purchaseService.sales();
        int totalStock = 0;
        double inventoryValue = 0;
        double todaySales = 0;
        double todayGrossProfit = 0;
        double totalGrossProfit = 0;
        LocalDate today = LocalDate.now();
        for (ProductSnapshot product : products) {
            totalStock += product.getStock();
            inventoryValue += product.getStock() * product.getCostPrice();
        }
        for (SaleRecord sale : sales) {
            totalGrossProfit += sale.getGrossProfit();
            if (sale.getCreatedAt() != null && today.equals(sale.getCreatedAt().toLocalDate())) {
                todaySales += sale.getTotalAmount();
                todayGrossProfit += sale.getGrossProfit();
            }
        }

        return ResponseData.map(
                "cards", ResponseData.list(
                        ResponseData.map("label", "库存金额", "value", "¥" + Math.round(inventoryValue), "trend", "实时"),
                        ResponseData.map("label", "今日销售", "value", "¥" + Math.round(todaySales), "trend", "今日流水"),
                        ResponseData.map("label", "总库存", "value", String.valueOf(totalStock), "trend", products.size() + " 件物品"),
                        ResponseData.map("label", "采购记录", "value", String.valueOf(purchases.size()), "trend", "已入库"),
                        ResponseData.map("label", "累计回血", "value", "¥" + Math.round(totalGrossProfit), "trend", "今日 ¥" + Math.round(todayGrossProfit))
                ),
                "salesSummary", ResponseData.map(
                        "todaySales", todaySales,
                        "todayGrossProfit", todayGrossProfit,
                        "totalGrossProfit", totalGrossProfit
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

    @PutMapping("/purchases/{orderNo}/amount")
    public PurchaseRecord updatePurchaseAmount(
            @PathVariable("orderNo") String orderNo,
            @RequestBody AmountUpdateRequest request
    ) {
        request.setOrderNo(orderNo);
        return purchaseService.updatePurchaseAmount(request);
    }

    @PutMapping("/purchases/{orderNo}")
    public PurchaseRecord updatePurchaseDetails(
            @PathVariable("orderNo") String orderNo,
            @RequestBody TradeDetailUpdateRequest request
    ) {
        return purchaseService.updatePurchaseDetails(orderNo, request);
    }

    @GetMapping("/sales")
    public List<SaleRecord> sales() {
        return purchaseService.sales();
    }

    @PostMapping("/sales")
    public SaleRecord createSale(@RequestBody SaleRequest request) {
        return purchaseService.createSale(request);
    }

    @PutMapping("/sales/{orderNo}/amount")
    public SaleRecord updateSaleAmount(
            @PathVariable("orderNo") String orderNo,
            @RequestBody AmountUpdateRequest request
    ) {
        request.setOrderNo(orderNo);
        return purchaseService.updateSaleAmount(request);
    }

    @PutMapping("/sales/{orderNo}")
    public SaleRecord updateSaleDetails(
            @PathVariable("orderNo") String orderNo,
            @RequestBody TradeDetailUpdateRequest request
    ) {
        return purchaseService.updateSaleDetails(orderNo, request);
    }

    @PostMapping("/stock-adjustments")
    public StockRecord adjustStock(@RequestBody StockAdjustmentRequest request) {
        return purchaseService.adjustStock(request);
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
