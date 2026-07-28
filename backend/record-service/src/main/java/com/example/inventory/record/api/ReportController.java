package com.example.inventory.record.api;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/report")
public class ReportController {
    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return ResponseData.map(
                "summary", ResponseData.list(
                        ResponseData.map("label", "库存总金额", "value", 42860),
                        ResponseData.map("label", "30天销售额", "value", 18620),
                        ResponseData.map("label", "30天利润", "value", 5260),
                        ResponseData.map("label", "家庭总估值", "value", 18430)
                ),
                "trend", ResponseData.list(
                        ResponseData.map("date", "07-15", "sales", 930, "profit", 260),
                        ResponseData.map("date", "07-16", "sales", 1280, "profit", 360),
                        ResponseData.map("date", "07-17", "sales", 860, "profit", 180),
                        ResponseData.map("date", "07-18", "sales", 1420, "profit", 410),
                        ResponseData.map("date", "07-19", "sales", 1660, "profit", 520)
                ),
                "inventoryRanking", ResponseData.list(
                        ResponseData.map("name", "蓝牙耳机", "value", 12800),
                        ResponseData.map("name", "手机支架", "value", 8600),
                        ResponseData.map("name", "数据线", "value", 5200)
                ),
                "homeDistribution", ResponseData.list(
                        ResponseData.map("name", "食品", "value", 36),
                        ResponseData.map("name", "日用品", "value", 28),
                        ResponseData.map("name", "数码", "value", 22),
                        ResponseData.map("name", "药品", "value", 14)
                ),
                "alerts", ResponseData.list("6 件物品低库存", "5 个家庭物品快过期", "9 个家庭物品建议补货")
        );
    }
}
