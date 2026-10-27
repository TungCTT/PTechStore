package com.ptechstore.backend_service.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionRequest {
    @NotBlank
    String name;

    @NotNull
    LocalDate startDate;

    @NotNull
    LocalDate endDate;

    String description;

    @NotEmpty(message = "PROMOTION_ITEMS_EMPTY")
    List<@Valid PromotionItemRequest> items;
}
