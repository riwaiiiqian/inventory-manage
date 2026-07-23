package com.example.inventory.record.api;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class ResponseData {
    private ResponseData() {
    }

    static Map<String, Object> map(Object... entries) {
        Map<String, Object> data = new LinkedHashMap<>();
        for (int index = 0; index < entries.length; index += 2) {
            data.put(String.valueOf(entries[index]), entries[index + 1]);
        }
        return data;
    }

    @SafeVarargs
    static <T> List<T> list(T... items) {
        return Arrays.asList(items);
    }
}

