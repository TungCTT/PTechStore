package com.ptechstore.backend_service.service.stockentry;

import com.ptechstore.backend_service.dto.request.StockEntryCreationRequest;
import com.ptechstore.backend_service.dto.request.StockEntryItemRequest;
import com.ptechstore.backend_service.dto.request.StockEntryUpdateRequest;
import com.ptechstore.backend_service.dto.response.StockEntryItemResponse;
import com.ptechstore.backend_service.dto.response.StockEntryResponse;
import com.ptechstore.backend_service.dto.response.SupplierResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.StockEntry;
import com.ptechstore.backend_service.model.StockEntryItem;
import com.ptechstore.backend_service.model.Supplier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.StockEntryItemRepository;
import com.ptechstore.backend_service.repository.StockEntryRepository;
import com.ptechstore.backend_service.repository.SupplierRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StockEntryService implements IStockEntryService {
    StockEntryRepository stockEntryRepository;
    StockEntryItemRepository stockEntryItemRepository;
    SupplierRepository supplierRepository;
    ProductVariantRepository productVariantRepository;
    UserRepository userRepository;

    @Override
    @Transactional
    public StockEntryResponse create(StockEntryCreationRequest request) {
        if (CollectionUtils.isEmpty(request.getItems()))
            throw new AppException(ErrorCode.STOCK_ENTRY_ITEMS_EMPTY);

        Supplier supplier = findSupplier(request.getSupplierId());
        User admin = resolveAdmin(request.getAdminId());

        StockEntry stockEntry = new StockEntry();
        stockEntry.setSupplier(supplier);
        stockEntry.setAdmin(admin);
        stockEntry.setEntryDate(request.getEntryDate() == null ? LocalDateTime.now() : request.getEntryDate());

        StockEntry savedEntry = stockEntryRepository.save(stockEntry);

        List<StockEntryItem> itemsToSave = new ArrayList<>();
        for (StockEntryItemRequest itemRequest : request.getItems()) {
            if (itemRequest.getQuantity() == null || itemRequest.getQuantity() <= 0)
                throw new AppException(ErrorCode.INVALID_STOCK_QUANTITY);

            ProductVariant variant = findVariant(itemRequest.getVariantId());
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            variant.setStock(currentStock + itemRequest.getQuantity());
            productVariantRepository.save(variant);

            itemsToSave.add(toItemEntity(savedEntry, variant, itemRequest));
        }

        List<StockEntryItem> savedItems = stockEntryItemRepository.saveAll(itemsToSave);
        return toResponse(savedEntry, savedItems);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockEntryResponse> getAll() {
        return stockEntryRepository.findAllByOrderByEntryDateDesc().stream()
                .map(entry -> toResponse(entry, stockEntryItemRepository.findAllByStockEntry_Id(entry.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public StockEntryResponse getById(String id) {
        StockEntry stockEntry = findStockEntry(id);
        List<StockEntryItem> items = stockEntryItemRepository.findAllByStockEntry_Id(id);
        return toResponse(stockEntry, items);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockEntryResponse> getBySupplierId(String supplierId) {
        findSupplier(supplierId);
        return stockEntryRepository.findAllBySupplier_IdOrderByEntryDateDesc(supplierId).stream()
                .map(entry -> toResponse(entry, stockEntryItemRepository.findAllByStockEntry_Id(entry.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockEntryItemResponse> getItemsByVariantId(String variantId) {
        findVariant(variantId);
        return stockEntryItemRepository.findAllByVariant_Id(variantId).stream()
                .map(this::toItemResponse)
                .toList();
    }

    @Override
    @Transactional
    public StockEntryResponse update(String id, StockEntryUpdateRequest request) {
        if (CollectionUtils.isEmpty(request.getItems()))
            throw new AppException(ErrorCode.STOCK_ENTRY_ITEMS_EMPTY);

        StockEntry stockEntry = findStockEntry(id);
        Supplier supplier = findSupplier(request.getSupplierId());

        List<StockEntryItem> existingItems = stockEntryItemRepository.findAllByStockEntry_Id(id);
        Map<String, ProductVariant> affectedVariants = new LinkedHashMap<>();

        for (StockEntryItem oldItem : existingItems) {
            ProductVariant variant = affectedVariants.computeIfAbsent(
                    oldItem.getVariant().getId(),
                    k -> oldItem.getVariant()
            );
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            variant.setStock(currentStock - oldItem.getQuantity());
        }

        List<StockEntryItem> newItems = new ArrayList<>();
        for (StockEntryItemRequest itemRequest : request.getItems()) {
            if (itemRequest.getQuantity() == null || itemRequest.getQuantity() <= 0)
                throw new AppException(ErrorCode.INVALID_STOCK_QUANTITY);

            ProductVariant variant = affectedVariants.computeIfAbsent(
                    itemRequest.getVariantId(),
                    this::findVariant
            );
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            variant.setStock(currentStock + itemRequest.getQuantity());

            newItems.add(toItemEntity(stockEntry, variant, itemRequest));
        }

        for (ProductVariant variant : affectedVariants.values()) {
            if (variant.getStock() < 0)
                throw new AppException(ErrorCode.INSUFFICIENT_STOCK_FOR_ROLLBACK);
        }

        productVariantRepository.saveAll(affectedVariants.values());
        stockEntryItemRepository.deleteAll(existingItems);
        stockEntryItemRepository.flush();

        stockEntry.setSupplier(supplier);
        if (request.getEntryDate() != null)
            stockEntry.setEntryDate(request.getEntryDate());

        StockEntry savedEntry = stockEntryRepository.save(stockEntry);
        List<StockEntryItem> savedItems = stockEntryItemRepository.saveAll(newItems);
        return toResponse(savedEntry, savedItems);
    }

    @Override
    @Transactional
    public void delete(String id) {
        StockEntry stockEntry = findStockEntry(id);
        List<StockEntryItem> existingItems = stockEntryItemRepository.findAllByStockEntry_Id(id);

        Map<String, ProductVariant> affectedVariants = new LinkedHashMap<>();
        for (StockEntryItem item : existingItems) {
            ProductVariant variant = affectedVariants.computeIfAbsent(
                    item.getVariant().getId(),
                    k -> item.getVariant()
            );
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            if (currentStock - item.getQuantity() < 0)
                throw new AppException(ErrorCode.INSUFFICIENT_STOCK_FOR_ROLLBACK);

            variant.setStock(currentStock - item.getQuantity());
        }

        productVariantRepository.saveAll(affectedVariants.values());
        stockEntryItemRepository.deleteAll(existingItems);
        stockEntryRepository.delete(stockEntry);
    }

    private StockEntry findStockEntry(String id) {
        return stockEntryRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.STOCK_ENTRY_NOT_EXISTED));
    }

    private Supplier findSupplier(String id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SUPPLIER_NOT_EXISTED));
    }

    private ProductVariant findVariant(String id) {
        return productVariantRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
    }

    private User resolveAdmin(String adminId) {
        if (StringUtils.hasText(adminId)) {
            return userRepository.findById(adminId)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        }

        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private StockEntryItem toItemEntity(
            StockEntry stockEntry,
            ProductVariant variant,
            StockEntryItemRequest request) {
        StockEntryItem item = new StockEntryItem();
        item.setStockEntry(stockEntry);
        item.setVariant(variant);
        item.setQuantity(request.getQuantity());
        item.setUnitCost(request.getUnitCost());
        return item;
    }

    private StockEntryResponse toResponse(StockEntry stockEntry, List<StockEntryItem> items) {
        List<StockEntryItemResponse> itemResponses = items.stream()
                .map(this::toItemResponse)
                .toList();

        BigDecimal totalCost = itemResponses.stream()
                .map(StockEntryItemResponse::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return StockEntryResponse.builder()
                .id(stockEntry.getId())
                .supplier(toSupplierResponse(stockEntry.getSupplier()))
                .adminId(stockEntry.getAdmin().getId())
                .adminFullName(stockEntry.getAdmin().getFullName())
                .entryDate(stockEntry.getEntryDate())
                .totalCost(totalCost)
                .items(itemResponses)
                .build();
    }

    private SupplierResponse toSupplierResponse(Supplier supplier) {
        return SupplierResponse.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .contactInfo(supplier.getContactInfo())
                .address(supplier.getAddress())
                .build();
    }

    private StockEntryItemResponse toItemResponse(StockEntryItem item) {
        BigDecimal subtotal = item.getUnitCost()
                .multiply(BigDecimal.valueOf(item.getQuantity()));

        return StockEntryItemResponse.builder()
                .id(item.getId())
                .stockEntryId(item.getStockEntry().getId())
                .variantId(item.getVariant().getId())
                .sku(item.getVariant().getSku())
                .productName(item.getVariant().getProduct().getName())
                .quantity(item.getQuantity())
                .unitCost(item.getUnitCost())
                .subtotal(subtotal)
                .build();
    }
}
