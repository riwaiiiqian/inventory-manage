package com.example.inventory.record.api;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trade")
public class TradeController {
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return ResponseData.map(
                "cards", ResponseData.list(
                        ResponseData.map("label", "库存金额", "value", "¥42,860", "trend", "+8.2%"),
                        ResponseData.map("label", "今日销售", "value", "¥1,280", "trend", "+12.0%"),
                        ResponseData.map("label", "低库存", "value", "6", "trend", "需要补货"),
                        ResponseData.map("label", "待入库", "value", "3", "trend", "采购中")
                ),
                "recentRecords", ResponseData.list(
                        ResponseData.map("title", "蓝牙耳机", "type", "销售出库", "amount", "¥299", "time", "09:40"),
                        ResponseData.map("title", "手机支架", "type", "采购入库", "amount", "¥560", "time", "昨天"),
                        ResponseData.map("title", "Type-C 数据线", "type", "库存调整", "amount", "12 件", "time", "周一")
                )
        );
    }
}
