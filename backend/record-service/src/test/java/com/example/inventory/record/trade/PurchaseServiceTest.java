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

    @Test
    void adjustStockUpdatesQuantityAndRecordsReason() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 5, 80));

        StockAdjustmentRequest adjustment = new StockAdjustmentRequest();
        adjustment.setProductId("p-001");
        adjustment.setQuantityDelta(-2);
        adjustment.setReason("损坏报废");

        StockRecord record = service.adjustStock(adjustment);

        assertEquals(3, service.products().get(0).getStock());
        assertEquals("STOCK_ADJUST", record.getType());
        assertEquals(-2, record.getChangeQuantity());
        assertEquals(3, record.getAfterQuantity());
        assertEquals("损坏报废", record.getReason());
    }

    @Test
    void adjustStockRejectsNegativeResult() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 1, 80));

        StockAdjustmentRequest adjustment = new StockAdjustmentRequest();
        adjustment.setProductId("p-001");
        adjustment.setQuantityDelta(-2);
        adjustment.setReason("盘点修正");

        assertThrows(IllegalArgumentException.class, () -> service.adjustStock(adjustment));
    }

    @Test
    void updatePurchaseAmountRecalculatesTotalAndItemCost() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 2, 80));

        AmountUpdateRequest update = new AmountUpdateRequest();
        update.setOrderNo("PO-1001");
        update.setUnitAmount(90);

        PurchaseRecord record = service.updatePurchaseAmount(update);

        assertEquals(90, record.getUnitCost());
        assertEquals(180, record.getTotalAmount());
        assertEquals(90, service.products().get(0).getCostPrice());
    }

    @Test
    void updateSaleAmountRecalculatesTotalAndRecovery() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 2, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(1);
        saleRequest.setUnitPrice(120);
        service.createSale(saleRequest);

        AmountUpdateRequest update = new AmountUpdateRequest();
        update.setOrderNo("SO-2001");
        update.setUnitAmount(150);

        SaleRecord record = service.updateSaleAmount(update);

        assertEquals(150, record.getUnitPrice());
        assertEquals(150, record.getTotalAmount());
        assertEquals(80, record.getCostAmount());
        assertEquals(70, record.getGrossProfit());
    }

    @Test
    void updatePurchaseDetailsRecalculatesStockAndRelatedSaleRecovery() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 5, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(2);
        saleRequest.setUnitPrice(120);
        SaleRecord sale = service.createSale(saleRequest);

        TradeDetailUpdateRequest update = new TradeDetailUpdateRequest();
        update.setProductName("无线耳机");
        update.setProductModel("BH-NEW");
        update.setQuantity(4);
        update.setUnitAmount(90);
        update.setPartnerName("新供应方");
        update.setNote("修正入库明细");

        PurchaseRecord purchase = service.updatePurchaseDetails("PO-1001", update);

        assertEquals("无线耳机", purchase.getProductName());
        assertEquals("BH-NEW", purchase.getProductModel());
        assertEquals(4, purchase.getQuantity());
        assertEquals(90, purchase.getUnitCost());
        assertEquals(360, purchase.getTotalAmount());
        assertEquals(2, service.products().get(0).getStock());
        assertEquals(90, service.products().get(0).getCostPrice());
        assertEquals("无线耳机", service.stockRecords().get(1).getProductName());
        assertEquals(4, service.stockRecords().get(1).getChangeQuantity());
        assertEquals(2, service.stockRecords().get(0).getAfterQuantity());
        assertEquals(180, sale.getCostAmount());
        assertEquals(60, sale.getGrossProfit());
    }

    @Test
    void updateSaleDetailsRecalculatesStockAmountAndRecovery() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 5, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(2);
        saleRequest.setUnitPrice(120);
        service.createSale(saleRequest);

        TradeDetailUpdateRequest update = new TradeDetailUpdateRequest();
        update.setProductName("无线耳机");
        update.setProductModel("BH-NEW");
        update.setQuantity(3);
        update.setUnitAmount(150);
        update.setPartnerName("线下客户");
        update.setNote("修正出库明细");

        SaleRecord sale = service.updateSaleDetails("SO-2001", update);

        assertEquals("无线耳机", sale.getProductName());
        assertEquals("BH-NEW", sale.getProductModel());
        assertEquals(3, sale.getQuantity());
        assertEquals(150, sale.getUnitPrice());
        assertEquals(450, sale.getTotalAmount());
        assertEquals(240, sale.getCostAmount());
        assertEquals(210, sale.getGrossProfit());
        assertEquals(2, service.products().get(0).getStock());
        assertEquals(-3, service.stockRecords().get(0).getChangeQuantity());
        assertEquals(2, service.stockRecords().get(0).getAfterQuantity());
    }

    @Test
    void updatePurchaseDetailsRejectsNegativeStockWithoutMutatingRecord() {
        PurchaseService service = new PurchaseService();
        service.createPurchase(request("p-001", "Bluetooth Headset", 5, 80));

        SaleRequest saleRequest = new SaleRequest();
        saleRequest.setProductId("p-001");
        saleRequest.setQuantity(4);
        saleRequest.setUnitPrice(120);
        service.createSale(saleRequest);

        TradeDetailUpdateRequest update = new TradeDetailUpdateRequest();
        update.setProductName("无线耳机");
        update.setQuantity(2);
        update.setUnitAmount(90);

        assertThrows(IllegalArgumentException.class,
                () -> service.updatePurchaseDetails("PO-1001", update));
        assertEquals(5, service.purchases().get(0).getQuantity());
        assertEquals(1, service.products().get(0).getStock());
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
