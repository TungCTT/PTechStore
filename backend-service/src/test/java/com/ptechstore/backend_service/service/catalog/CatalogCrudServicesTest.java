package com.ptechstore.backend_service.service.catalog;

import com.ptechstore.backend_service.dto.request.*;
import com.ptechstore.backend_service.dto.response.*;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.repository.*;
import com.ptechstore.backend_service.service.brand.BrandService;
import com.ptechstore.backend_service.service.category.CategoryService;
import com.ptechstore.backend_service.service.permission.PermissionService;
import com.ptechstore.backend_service.service.role.RoleService;
import com.ptechstore.backend_service.service.supplier.SupplierService;
import com.ptechstore.backend_service.service.tier.TierService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CatalogCrudServicesTest {

    @Mock BrandRepository brandRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock ProductRepository productRepository;
    @Mock SupplierRepository supplierRepository;
    @Mock StockEntryRepository stockEntryRepository;
    @Mock TierRepository tierRepository;
    @Mock RoleRepository roleRepository;
    @Mock PermissionRepository permissionRepository;

    @InjectMocks BrandService brandService;
    @InjectMocks CategoryService categoryService;
    @InjectMocks SupplierService supplierService;
    @InjectMocks TierService tierService;
    @InjectMocks RoleService roleService;
    @InjectMocks PermissionService permissionService;

    // ===================== BRAND =====================

    @Test
    void brandService_fullCrudAndErrorBranches() {
        BrandRequest req = BrandRequest.builder().name("ASUS").slug("asus").logoUrl("https://logo/asus.png").build();

        when(brandRepository.existsByName("ASUS")).thenReturn(false);
        when(brandRepository.existsBySlug("asus")).thenReturn(false);
        when(brandRepository.save(any(Brand.class))).thenAnswer(inv -> {
            Brand b = inv.getArgument(0);
            if (b.getId() == null) b.setId("b-1");
            return b;
        });

        BrandResponse created = brandService.create(req);
        assertEquals("b-1", created.getId());
        assertEquals("ASUS", created.getName());

        // Duplicate on create
        when(brandRepository.existsByName("ASUS")).thenReturn(true);
        assertEquals(ErrorCode.BRAND_EXISTED,
                assertThrows(AppException.class, () -> brandService.create(req)).getErrorCode());

        // Get all & by id
        Brand existing = new Brand();
        existing.setId("b-1");
        existing.setName("ASUS");
        existing.setSlug("asus");
        when(brandRepository.findAll()).thenReturn(List.of(existing));
        when(brandRepository.findById("b-1")).thenReturn(Optional.of(existing));
        when(brandRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, brandService.getAll().size());
        assertEquals("ASUS", brandService.getById("b-1").getName());
        assertEquals(ErrorCode.BRAND_NOT_EXISTED,
                assertThrows(AppException.class, () -> brandService.getById("missing")).getErrorCode());

        // Update success & duplicate slug
        BrandRequest updateReq = BrandRequest.builder().name("ASUS ROG").slug("asus-rog").logoUrl("url").build();
        when(brandRepository.existsByNameAndIdNot("ASUS ROG", "b-1")).thenReturn(false);
        when(brandRepository.existsBySlugAndIdNot("asus-rog", "b-1")).thenReturn(false);
        assertEquals("ASUS ROG", brandService.update("b-1", updateReq).getName());

        when(brandRepository.existsBySlugAndIdNot("asus-rog", "b-1")).thenReturn(true);
        assertEquals(ErrorCode.BRAND_EXISTED,
                assertThrows(AppException.class, () -> brandService.update("b-1", updateReq)).getErrorCode());

        // Delete in use & success
        when(productRepository.existsByBrand_Id("b-1")).thenReturn(true);
        assertEquals(ErrorCode.BRAND_IN_USE,
                assertThrows(AppException.class, () -> brandService.delete("b-1")).getErrorCode());

        when(productRepository.existsByBrand_Id("b-1")).thenReturn(false);
        brandService.delete("b-1");
        verify(brandRepository).deleteById("b-1");
    }

    // ===================== CATEGORY =====================

    @Test
    void categoryService_fullCrudAndErrorBranches() {
        CategoryRequest req = CategoryRequest.builder().name("Laptop").slug("laptop").build();

        when(categoryRepository.existsByName("Laptop")).thenReturn(false);
        when(categoryRepository.existsBySlug("laptop")).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> {
            Category c = inv.getArgument(0);
            if (c.getId() == null) c.setId("c-1");
            return c;
        });

        CategoryResponse created = categoryService.create(req);
        assertEquals("c-1", created.getId());

        when(categoryRepository.existsBySlug("laptop")).thenReturn(true);
        assertEquals(ErrorCode.CATEGORY_EXISTED,
                assertThrows(AppException.class, () -> categoryService.create(req)).getErrorCode());

        Category existing = new Category();
        existing.setId("c-1");
        existing.setName("Laptop");
        existing.setSlug("laptop");
        when(categoryRepository.findAll()).thenReturn(List.of(existing));
        when(categoryRepository.findById("c-1")).thenReturn(Optional.of(existing));
        when(categoryRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, categoryService.getAll().size());
        assertEquals("Laptop", categoryService.getById("c-1").getName());
        assertEquals(ErrorCode.CATEGORY_NOT_EXISTED,
                assertThrows(AppException.class, () -> categoryService.getById("missing")).getErrorCode());

        CategoryRequest updateReq = CategoryRequest.builder().name("Laptop Gaming").slug("laptop-gaming").build();
        when(categoryRepository.existsByNameAndIdNot("Laptop Gaming", "c-1")).thenReturn(false);
        when(categoryRepository.existsBySlugAndIdNot("laptop-gaming", "c-1")).thenReturn(false);
        assertEquals("Laptop Gaming", categoryService.update("c-1", updateReq).getName());

        when(categoryRepository.existsByNameAndIdNot("Laptop Gaming", "c-1")).thenReturn(true);
        assertEquals(ErrorCode.CATEGORY_EXISTED,
                assertThrows(AppException.class, () -> categoryService.update("c-1", updateReq)).getErrorCode());

        when(productRepository.existsByCategory_Id("c-1")).thenReturn(true);
        assertEquals(ErrorCode.CATEGORY_IN_USE,
                assertThrows(AppException.class, () -> categoryService.delete("c-1")).getErrorCode());

        when(productRepository.existsByCategory_Id("c-1")).thenReturn(false);
        categoryService.delete("c-1");
        verify(categoryRepository).deleteById("c-1");
    }

    // ===================== SUPPLIER =====================

    @Test
    void supplierService_fullCrudAndErrorBranches() {
        SupplierRequest req = SupplierRequest.builder()
                .name("FPT Synnex")
                .contactInfo("024-7300-1234")
                .address("Ha Noi")
                .build();

        when(supplierRepository.existsByName("FPT Synnex")).thenReturn(false);
        when(supplierRepository.save(any(Supplier.class))).thenAnswer(inv -> {
            Supplier s = inv.getArgument(0);
            if (s.getId() == null) s.setId("s-1");
            return s;
        });

        assertEquals("s-1", supplierService.create(req).getId());

        when(supplierRepository.existsByName("FPT Synnex")).thenReturn(true);
        assertEquals(ErrorCode.SUPPLIER_EXISTED,
                assertThrows(AppException.class, () -> supplierService.create(req)).getErrorCode());

        Supplier existing = new Supplier();
        existing.setId("s-1");
        existing.setName("FPT Synnex");
        when(supplierRepository.findAll()).thenReturn(List.of(existing));
        when(supplierRepository.findById("s-1")).thenReturn(Optional.of(existing));
        when(supplierRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, supplierService.getAll().size());
        assertEquals("FPT Synnex", supplierService.getById("s-1").getName());
        assertEquals(ErrorCode.SUPPLIER_NOT_EXISTED,
                assertThrows(AppException.class, () -> supplierService.getById("missing")).getErrorCode());

        SupplierRequest updateReq = SupplierRequest.builder().name("Digiworld").contactInfo("028").address("HCM").build();
        when(supplierRepository.existsByNameAndIdNot("Digiworld", "s-1")).thenReturn(false);
        assertEquals("Digiworld", supplierService.update("s-1", updateReq).getName());

        when(supplierRepository.existsByNameAndIdNot("Digiworld", "s-1")).thenReturn(true);
        assertEquals(ErrorCode.SUPPLIER_EXISTED,
                assertThrows(AppException.class, () -> supplierService.update("s-1", updateReq)).getErrorCode());

        when(stockEntryRepository.existsBySupplier_Id("s-1")).thenReturn(true);
        assertEquals(ErrorCode.SUPPLIER_IN_USE,
                assertThrows(AppException.class, () -> supplierService.delete("s-1")).getErrorCode());

        when(stockEntryRepository.existsBySupplier_Id("s-1")).thenReturn(false);
        supplierService.delete("s-1");
        verify(supplierRepository).deleteById("s-1");
    }

    // ===================== TIER =====================

    @Test
    void tierService_fullCrudAndErrorBranches() {
        TierRequest req = TierRequest.builder()
                .tierName("Gold")
                .minPoints(500)
                .discountRate(new BigDecimal("0.05"))
                .description("Gold member")
                .build();

        when(tierRepository.existsByTierName("Gold")).thenReturn(false);
        when(tierRepository.save(any(Tier.class))).thenAnswer(inv -> {
            Tier t = inv.getArgument(0);
            if (t.getId() == null) t.setId("t-1");
            return t;
        });

        TierResponse created = tierService.create(req);
        assertEquals("Gold", created.getTierName());

        when(tierRepository.existsByTierName("Gold")).thenReturn(true);
        assertEquals(ErrorCode.TIER_EXISTED,
                assertThrows(AppException.class, () -> tierService.create(req)).getErrorCode());

        Tier existing = new Tier();
        existing.setId("t-1");
        existing.setTierName("Gold");
        when(tierRepository.findAll()).thenReturn(List.of(existing));
        when(tierRepository.findById("t-1")).thenReturn(Optional.of(existing));
        when(tierRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, tierService.getAll().size());
        assertEquals("Gold", tierService.getById("t-1").getTierName());
        assertEquals(ErrorCode.TIER_NOT_EXISTED,
                assertThrows(AppException.class, () -> tierService.getById("missing")).getErrorCode());

        assertEquals("Gold", tierService.update("t-1", req).getTierName());

        when(tierRepository.existsById("t-1")).thenReturn(true);
        tierService.delete("t-1");
        verify(tierRepository).deleteById("t-1");

        when(tierRepository.existsById("missing")).thenReturn(false);
        assertEquals(ErrorCode.TIER_NOT_EXISTED,
                assertThrows(AppException.class, () -> tierService.delete("missing")).getErrorCode());
    }

    // ===================== ROLE =====================

    @Test
    void roleService_fullCrudAndPermissionManagement() {
        Permission p1 = new Permission();
        p1.setId("p-1");
        p1.setName("MANAGE_ORDER");
        Permission p2 = new Permission();
        p2.setId("p-2");
        p2.setName("MANAGE_PRODUCT");

        RoleRequest req = RoleRequest.builder().name("STAFF").permissionIds(Set.of("p-1")).build();
        when(roleRepository.existsByName("STAFF")).thenReturn(false);
        when(permissionRepository.findAllById(Set.of("p-1"))).thenReturn(List.of(p1));
        when(roleRepository.save(any(Role.class))).thenAnswer(inv -> {
            Role r = inv.getArgument(0);
            if (r.getId() == null) r.setId("r-1");
            return r;
        });

        RoleResponse created = roleService.create(req);
        assertEquals("STAFF", created.getName());
        assertEquals(1, created.getPermissions().size());

        when(roleRepository.existsByName("STAFF")).thenReturn(true);
        assertEquals(ErrorCode.ROLE_EXISTED,
                assertThrows(AppException.class, () -> roleService.create(req)).getErrorCode());

        Role existing = new Role();
        existing.setId("r-1");
        existing.setName("STAFF");
        existing.setPermissions(new HashSet<>(Set.of(p1)));

        when(roleRepository.findAll()).thenReturn(List.of(existing));
        when(roleRepository.findById("r-1")).thenReturn(Optional.of(existing));
        when(roleRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, roleService.getAll().size());
        assertEquals("STAFF", roleService.getById("r-1").getName());
        assertEquals(ErrorCode.ROLE_NOT_EXISTED,
                assertThrows(AppException.class, () -> roleService.getById("missing")).getErrorCode());

        // Assign & remove permissions
        when(permissionRepository.findAllById(Set.of("p-2"))).thenReturn(List.of(p2));
        RoleResponse assigned = roleService.assignPermissions("r-1", Set.of("p-2"));
        assertEquals(2, assigned.getPermissions().size());

        RoleResponse assignedEmpty = roleService.assignPermissions("r-1", Set.of());
        assertEquals(2, assignedEmpty.getPermissions().size());

        RoleResponse removed = roleService.removePermissions("r-1", Set.of("p-1"));
        assertEquals(1, removed.getPermissions().size());

        // Delete
        when(roleRepository.existsById("r-1")).thenReturn(true);
        roleService.delete("r-1");
        verify(roleRepository).deleteById("r-1");

        when(roleRepository.existsById("missing")).thenReturn(false);
        assertEquals(ErrorCode.ROLE_NOT_EXISTED,
                assertThrows(AppException.class, () -> roleService.delete("missing")).getErrorCode());
    }

    // ===================== PERMISSION =====================

    @Test
    void permissionService_fullCrudAndErrorBranches() {
        PermissionRequest req = PermissionRequest.builder().name("EXPORT_REPORT").build();

        when(permissionRepository.existsByName("EXPORT_REPORT")).thenReturn(false);
        when(permissionRepository.save(any(Permission.class))).thenAnswer(inv -> {
            Permission p = inv.getArgument(0);
            if (p.getId() == null) p.setId("p-1");
            return p;
        });

        assertEquals("p-1", permissionService.create(req).getId());

        when(permissionRepository.existsByName("EXPORT_REPORT")).thenReturn(true);
        assertEquals(ErrorCode.PERMISSION_EXISTED,
                assertThrows(AppException.class, () -> permissionService.create(req)).getErrorCode());

        Permission existing = new Permission();
        existing.setId("p-1");
        existing.setName("EXPORT_REPORT");
        when(permissionRepository.findAll()).thenReturn(List.of(existing));
        when(permissionRepository.findById("p-1")).thenReturn(Optional.of(existing));
        when(permissionRepository.findById("missing")).thenReturn(Optional.empty());

        assertEquals(1, permissionService.getAll().size());
        assertEquals("EXPORT_REPORT", permissionService.getById("p-1").getName());
        assertEquals(ErrorCode.PERMISSION_NOT_EXISTED,
                assertThrows(AppException.class, () -> permissionService.getById("missing")).getErrorCode());

        when(permissionRepository.existsById("p-1")).thenReturn(true);
        permissionService.delete("p-1");
        verify(permissionRepository).deleteById("p-1");

        when(permissionRepository.existsById("missing")).thenReturn(false);
        assertEquals(ErrorCode.PERMISSION_NOT_EXISTED,
                assertThrows(AppException.class, () -> permissionService.delete("missing")).getErrorCode());
    }
}
