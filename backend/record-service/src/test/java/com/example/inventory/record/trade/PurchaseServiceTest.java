package com.example.inventory.record.trade;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class PurchaseServiceTest {
    @Test
    void createPurchaseIncreasesStockAndRecordsInbound() {
        PurchaseService service = new PurchaseService();

        PurchaseRequest request = new PurchaseRequest();
        request.setProductId("p-001");
        request.setProductName("Bluetooth Headset");
        request.setProductModel("BH-2026");
        request.setSupplierName("Default Supplier");
        request.setQuantity(5);
        request.setUnitCost(80);
        request.setNote("first inbound");

        PurchaseRecord record = service.createPurchase(request);

        assertEquals("p-001", record.getProductId());
        assertEquals("BH-2026", record.getProductModel());
        assertEquals(5, record.getQuantity());
        assertEquals(400, record.getTotalAmount());
        assertEquals(5, service.products().get(0).getStock());
        assertEquals("BH-2026", service.products().get(0).getModel());
        assertEquals(1, service.purchases().size());
        assertEquals(1, service.stockRecords().size());
        assertEquals("PURCHASE_IN", service.stockRecords().get(0).getType());
        assertEquals("BH-2026", service.stockRecords().get(0).getProductModel());
    }

    @Test
    void productsAreSortedByLatestInboundTime() {
        PurchaseService service = new PurchaseService();

        service.createPurchase(request("p-001", "Bluetooth Headset", 1, 80));
        service.createPurchase(request("p-002", "Phone Stand", 1, 40));
        service.createPurchase(request("p-001", "Bluetooth Headset", 2, 82));

        assertEquals("p-001", service.products().get(0).getId());
        assertEquals(3, service.products().get(0).getStock());
    }

    @Test
    void purchasePageSupportsPageAndSize() {
        PurchaseService service = new PurchaseService();

        service.createPurchase(request("p-001", "One", 1, 10));
        service.createPurchase(request("p-002", "Two", 1, 20));
        service.createPurchase(request("p-003", "Three", 1, 30));

        PurchasePage page = service.purchasePage(2, 1);

        assertEquals(2, page.getPage());
        assertEquals(1, page.getSize());
        assertEquals(3, page.getTotal());
        assertEquals(1, page.getItems().size());
        assertEquals("p-002", page.getItems().get(0).getProductId());
    }

    @Test
    void createSaleReducesStockAndCalculatesGrossProfit() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 5, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(2);
        saleRequest.setUnitPrice(120);
        saleRequest.setNote("sold online");

        SaleRecord record = service.createSale(saleRequest);

        assertEquals("p-001", record.getProductId());
        assertEquals(240, record.getTotalAmount());
        assertEquals(160, record.getCostAmount());
        assertEquals(80, record.getGrossProfit());
        assertEquals(3, service.products().get(0).getStock());
        assertEquals(1, service.sales().size());
        assertEquals("SALE_OUT", service.stockRecords().get(0).getType());
        assertEquals(-2, service.stockRecords().get(0).getChangeQuantity());
    }

    @Test
    void createSaleRejectsInsufficientStock() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 1, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(2);
        saleRequest.setUnitPrice(120);

        assertThrows(IllegalArgumentException.class, () -> service.createSale(saleRequest));
    }

    private PurchaseRequest request(String productId, String productName, int quantity, double unitCost) {
        PurchaseRequest request = new PurchaseRequest();
        request.setProductId(productId);
        request.setProductName(productName);
        request.setQuantity(quantity);
        request.setUnitCost(unitCost);
        return request;
    }
}
