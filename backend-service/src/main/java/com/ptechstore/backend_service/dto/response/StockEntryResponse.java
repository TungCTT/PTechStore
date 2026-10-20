package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StockEntryResponse {
    String id;
    SupplierResponse supplier;
    String adminId;
    String adminFullName;
    LocalDateTime entryDate;
    BigDecimal totalCost;
    List<StockEntryItemResponse> items;
}
