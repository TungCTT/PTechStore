package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.StockEntryCreationRequest;
import com.ptechstore.backend_service.dto.request.StockEntryUpdateRequest;
import com.ptechstore.backend_service.dto.response.StockEntryItemResponse;
import com.ptechstore.backend_service.dto.response.StockEntryResponse;
import com.ptechstore.backend_service.service.stockentry.IStockEntryService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stock-entries")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasRole('ADMIN')")
public class StockEntryController {
    IStockEntryService stockEntryService;

    @PostMapping
    ApiResponse<StockEntryResponse> create(@RequestBody @Valid StockEntryCreationRequest request) {
        return ApiResponse.<StockEntryResponse>builder()
                .result(stockEntryService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<StockEntryResponse>> getAll() {
        return ApiResponse.<List<StockEntryResponse>>builder()
                .result(stockEntryService.getAll())
                .build();
    }

    @GetMapping("/{stockEntryId}")
    ApiResponse<StockEntryResponse> getById(@PathVariable String stockEntryId) {
        return ApiResponse.<StockEntryResponse>builder()
                .result(stockEntryService.getById(stockEntryId))
                .build();
    }

    @GetMapping("/supplier/{supplierId}")
    ApiResponse<List<StockEntryResponse>> getBySupplierId(@PathVariable String supplierId) {
        return ApiResponse.<List<StockEntryResponse>>builder()
                .result(stockEntryService.getBySupplierId(supplierId))
                .build();
    }

    @GetMapping("/variant/{variantId}/items")
    ApiResponse<List<StockEntryItemResponse>> getItemsByVariantId(@PathVariable String variantId) {
        return ApiResponse.<List<StockEntryItemResponse>>builder()
                .result(stockEntryService.getItemsByVariantId(variantId))
                .build();
    }

    @PutMapping("/{stockEntryId}")
    ApiResponse<StockEntryResponse> update(
            @PathVariable String stockEntryId,
            @RequestBody @Valid StockEntryUpdateRequest request) {
        return ApiResponse.<StockEntryResponse>builder()
                .result(stockEntryService.update(stockEntryId, request))
                .build();
    }

    @DeleteMapping("/{stockEntryId}")
    ApiResponse<Void> delete(@PathVariable String stockEntryId) {
        stockEntryService.delete(stockEntryId);
        return ApiResponse.<Void>builder().build();
    }
}
