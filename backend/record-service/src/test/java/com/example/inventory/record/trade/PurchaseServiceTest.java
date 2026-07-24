package com.example.inventory.record.trade;

import static org.junit.jupiter.api.Assertions.assertEquals;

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
}
