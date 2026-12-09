package com.ptechstore.backend_service.service.stockentry;

import com.ptechstore.backend_service.dto.request.StockEntryCreationRequest;
import com.ptechstore.backend_service.dto.request.StockEntryItemRequest;
import com.ptechstore.backend_service.dto.request.StockEntryUpdateRequest;
import com.ptechstore.backend_service.dto.response.StockEntryResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockEntryServiceTest {

    @Mock
    private StockEntryRepository stockEntryRepository;
    @Mock
    private StockEntryItemRepository stockEntryItemRepository;
    @Mock
    private SupplierRepository supplierRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private UserRepository userRepository;

    private StockEntryService stockEntryService;

    @BeforeEach
    void setUp() {
        stockEntryService = new StockEntryService(
                stockEntryRepository,
                stockEntryItemRepository,
                supplierRepository,
                productVariantRepository,
                userRepository
        );
    }

    private Supplier buildSupplier() {
        Supplier s = new Supplier();
        s.setId("sup-1");
        s.setName("Digiworld VN");
        return s;
    }

    private User buildAdmin() {
        User u = new User();
        u.setId("admin-1");
        u.setFullName("Admin");
        u.setEmail("admin@ptechstore.com");
        return u;
    }

    private ProductVariant buildVariant(String id, int stock) {
        Product p = new Product();
        p.setId("prod-1");
        p.setName("Laptop ASUS");

        ProductVariant v = new ProductVariant();
        v.setId(id);
        v.setSku("SKU-001");
        v.setStock(stock);
        v.setProduct(p);
        return v;
    }

    @Test
    void create_whenItemsEmptyOrInvalidQuantity_throwsExceptions() {
        StockEntryCreationRequest emptyReq = StockEntryCreationRequest.builder()
                .supplierId("sup-1")
                .adminId("admin-1")
                .items(List.of())
                .build();
        assertEquals(ErrorCode.STOCK_ENTRY_ITEMS_EMPTY,
                assertThrows(AppException.class, () -> stockEntryService.create(emptyReq)).getErrorCode());

        Supplier supplier = buildSupplier();
        User admin = buildAdmin();
        when(supplierRepository.findById("sup-1")).thenReturn(Optional.of(supplier));
        when(userRepository.findById("admin-1")).thenReturn(Optional.of(admin));
        when(stockEntryRepository.save(any(StockEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        StockEntryCreationRequest badQty = StockEntryCreationRequest.builder()
                .supplierId("sup-1")
                .adminId("admin-1")
                .items(List.of(StockEntryItemRequest.builder()
                        .variantId("var-1")
                        .quantity(0)
                        .unitCost(new BigDecimal("1000000"))
                        .build()))
                .build();
        assertEquals(ErrorCode.INVALID_STOCK_QUANTITY,
                assertThrows(AppException.class, () -> stockEntryService.create(badQty)).getErrorCode());
    }

    @Test
    void create_withValidItems_incrementsVariantStock() {
        Supplier supplier = buildSupplier();
        User admin = buildAdmin();
        ProductVariant variant = buildVariant("var-1", 5);

        when(supplierRepository.findById("sup-1")).thenReturn(Optional.of(supplier));
        when(userRepository.findById("admin-1")).thenReturn(Optional.of(admin));
        when(stockEntryRepository.save(any(StockEntry.class))).thenAnswer(inv -> {
            StockEntry e = inv.getArgument(0);
            e.setId("se-1");
            return e;
        });
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(stockEntryItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        StockEntryCreationRequest req = StockEntryCreationRequest.builder()
                .supplierId("sup-1")
                .adminId("admin-1")
                .items(List.of(StockEntryItemRequest.builder()
                        .variantId("var-1")
                        .quantity(10)
                        .unitCost(new BigDecimal("15000000"))
                        .build()))
                .build();

        StockEntryResponse response = stockEntryService.create(req);

        assertEquals("se-1", response.getId());
        assertEquals(15, variant.getStock());
        verify(productVariantRepository).save(variant);
    }

    @Test
    void update_adjustsStockDeltaAndSavesNewItems() {
        Supplier supplier = buildSupplier();
        User admin = buildAdmin();
        StockEntry entry = new StockEntry();
        entry.setId("se-1");
        entry.setSupplier(supplier);
        entry.setAdmin(admin);

        ProductVariant variant = buildVariant("var-1", 15);
        StockEntryItem oldItem = new StockEntryItem();
        oldItem.setId("sei-1");
        oldItem.setStockEntry(entry);
        oldItem.setVariant(variant);
        oldItem.setQuantity(10);
        oldItem.setUnitCost(new BigDecimal("15000000"));

        when(stockEntryRepository.findById("se-1")).thenReturn(Optional.of(entry));
        when(supplierRepository.findById("sup-1")).thenReturn(Optional.of(supplier));
        when(stockEntryItemRepository.findAllByStockEntry_Id("se-1")).thenReturn(List.of(oldItem));
        when(stockEntryRepository.save(any(StockEntry.class))).thenAnswer(inv -> inv.getArgument(0));
        when(stockEntryItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        StockEntryUpdateRequest req = StockEntryUpdateRequest.builder()
                .supplierId("sup-1")
                .entryDate(LocalDateTime.now())
                .items(List.of(StockEntryItemRequest.builder()
                        .variantId("var-1")
                        .quantity(8)
                        .unitCost(new BigDecimal("14000000"))
                        .build()))
                .build();

        StockEntryResponse updated = stockEntryService.update("se-1", req);

        // 15 - 10 + 8 = 13
        assertEquals(13, variant.getStock());
        assertEquals("se-1", updated.getId());
    }

    @Test
    void getAll_getById_getBySupplier_getItemsByVariant() {
        Supplier supplier = buildSupplier();
        User admin = buildAdmin();
        ProductVariant variant = buildVariant("var-1", 10);
        StockEntry entry = new StockEntry();
        entry.setId("se-1");
        entry.setSupplier(supplier);
        entry.setAdmin(admin);

        StockEntryItem item = new StockEntryItem();
        item.setId("sei-1");
        item.setStockEntry(entry);
        item.setVariant(variant);
        item.setQuantity(5);
        item.setUnitCost(new BigDecimal("10000000"));

        when(stockEntryRepository.findAllByOrderByEntryDateDesc()).thenReturn(List.of(entry));
        when(stockEntryRepository.findById("se-1")).thenReturn(Optional.of(entry));
        when(supplierRepository.findById("sup-1")).thenReturn(Optional.of(supplier));
        when(stockEntryRepository.findAllBySupplier_IdOrderByEntryDateDesc("sup-1")).thenReturn(List.of(entry));
        when(stockEntryItemRepository.findAllByStockEntry_Id("se-1")).thenReturn(List.of(item));
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(stockEntryItemRepository.findAllByVariant_Id("var-1")).thenReturn(List.of(item));

        assertEquals(1, stockEntryService.getAll().size());
        assertEquals("se-1", stockEntryService.getById("se-1").getId());
        assertEquals(1, stockEntryService.getBySupplierId("sup-1").size());
        assertEquals(1, stockEntryService.getItemsByVariantId("var-1").size());
    }

    @Test
    void delete_rollsBackStockWhenSufficient() {
        StockEntry entry = new StockEntry();
        entry.setId("se-1");

        ProductVariant variant = buildVariant("var-1", 12);
        StockEntryItem item = new StockEntryItem();
        item.setId("sei-1");
        item.setStockEntry(entry);
        item.setVariant(variant);
        item.setQuantity(10);

        when(stockEntryRepository.findById("se-1")).thenReturn(Optional.of(entry));
        when(stockEntryItemRepository.findAllByStockEntry_Id("se-1")).thenReturn(List.of(item));

        stockEntryService.delete("se-1");

        assertEquals(2, variant.getStock());
        verify(productVariantRepository).saveAll(any());
        verify(stockEntryRepository).delete(entry);
    }

    @Test
    void delete_whenCurrentStockLessThanEntryQuantity_throwsInsufficientStockForRollback() {
        StockEntry entry = new StockEntry();
        entry.setId("se-1");

        ProductVariant variant = buildVariant("var-1", 4);
        StockEntryItem item = new StockEntryItem();
        item.setId("sei-1");
        item.setStockEntry(entry);
        item.setVariant(variant);
        item.setQuantity(10);

        when(stockEntryRepository.findById("se-1")).thenReturn(Optional.of(entry));
        when(stockEntryItemRepository.findAllByStockEntry_Id("se-1")).thenReturn(List.of(item));

        AppException ex = assertThrows(AppException.class, () -> stockEntryService.delete("se-1"));

        assertEquals(ErrorCode.INSUFFICIENT_STOCK_FOR_ROLLBACK, ex.getErrorCode());
        verify(stockEntryRepository, never()).delete(any());
    }
}
