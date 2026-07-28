package com.example.inventory.record.api;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.inventory.record.trade.PurchaseRequest;
import com.example.inventory.record.trade.PurchaseService;
import com.example.inventory.record.trade.SaleRequest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class TradeControllerTest {
    @Test
    @SuppressWarnings("unchecked")
    void dashboardIncludesSalesAndGrossProfit() {
        PurchaseService service = new PurchaseService();

        PurchaseRequest purchase = new PurchaseRequest();
        purchase.setProductId("p-001");
        purchase.setProductName("Bluetooth Headset");
        purchase.setQuantity(2);
        purchase.setUnitCost(80);
        service.createPurchase(purchase);

        SaleRequest sale = new SaleRequest();
        sale.setProductId("p-001");
        sale.setQuantity(1);
        sale.setUnitPrice(120);
        service.createSale(sale);

        Map<String, Object> dashboard = new TradeController(service).dashboard();
        List<Map<String, Object>> cards = (List<Map<String, Object>>) dashboard.get("cards");

        assertEquals("¥120", findCard(cards, "今日销售").get("value"));
        assertEquals("¥40", findCard(cards, "累计回血").get("value"));
    }

    private Map<String, Object> findCard(List<Map<String, Object>> cards, String label) {
        for (Map<String, Object> card : cards) {
            if (label.equals(card.get("label"))) {
                return card;
            }
        }
        throw new AssertionError("card not found: " + label);
    }
}
