package com.ptechstore.backend_service.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StockEntryCreationRequest {
    @NotBlank
    String supplierId;

    String adminId;

    LocalDateTime entryDate;

    @NotEmpty(message = "STOCK_ENTRY_ITEMS_EMPTY")
    List<@Valid StockEntryItemRequest> items;
}
