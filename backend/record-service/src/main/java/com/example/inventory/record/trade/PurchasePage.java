package com.example.inventory.record.trade;

import java.util.Collections;
import java.util.List;

public class PurchasePage {
    private final int page;
    private final int size;
    private final int total;
    private final List<PurchaseRecord> items;

    public PurchasePage(int page, int size, int total, List<PurchaseRecord> items) {
        this.page = page;
        this.size = size;
        this.total = total;
        this.items = Collections.unmodifiableList(items);
    }

    public int getPage() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public int getTotal() {
        return total;
    }

    public int getTotalPages() {
        return size == 0 ? 0 : (int) Math.ceil((double) total / size);
    }

    public List<PurchaseRecord> getItems() {
        return items;
    }
}
