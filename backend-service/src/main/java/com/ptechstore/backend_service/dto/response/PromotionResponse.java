package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionResponse {
    String id;
    String name;
    LocalDate startDate;
    LocalDate endDate;
    String description;
    boolean active;
    List<PromotionItemResponse> items;
}
