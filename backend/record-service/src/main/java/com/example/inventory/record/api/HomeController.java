package com.example.inventory.record.api;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/home")
public class HomeController {
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return ResponseData.map(
                "cards", ResponseData.list(
                        ResponseData.map("label", "物品总数", "value", "286", "trend", "12 类"),
                        ResponseData.map("label", "家庭估值", "value", "¥18,430", "trend", "+3.5%"),
                        ResponseData.map("label", "快过期", "value", "5", "trend", "7 天内"),
                        ResponseData.map("label", "待补货", "value", "9", "trend", "建议处理")
                ),
                "recentItems", ResponseData.list(
                        ResponseData.map("title", "咖啡豆", "location", "厨房", "quantity", "2 袋", "status", "待补货"),
                        ResponseData.map("title", "感冒药", "location", "药箱", "quantity", "1 盒", "status", "快过期"),
                        ResponseData.map("title", "洗衣液", "location", "阳台", "quantity", "3 瓶", "status", "充足")
                )
        );
    }
}
