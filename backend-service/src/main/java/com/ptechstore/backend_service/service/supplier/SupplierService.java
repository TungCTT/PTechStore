package com.ptechstore.backend_service.service.supplier;

import com.ptechstore.backend_service.dto.request.SupplierRequest;
import com.ptechstore.backend_service.dto.response.SupplierResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Supplier;
import com.ptechstore.backend_service.repository.StockEntryRepository;
import com.ptechstore.backend_service.repository.SupplierRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SupplierService implements ISupplierService {
    SupplierRepository supplierRepository;
    StockEntryRepository stockEntryRepository;

    @Override
    @Transactional
    public SupplierResponse create(SupplierRequest request) {
        if (supplierRepository.existsByName(request.getName()))
            throw new AppException(ErrorCode.SUPPLIER_EXISTED);

        Supplier supplier = new Supplier();
        applyRequest(supplier, request);
        return toResponse(supplierRepository.save(supplier));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierResponse> getAll() {
        return supplierRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierResponse getById(String id) {
        return toResponse(findSupplier(id));
    }

    @Override
    @Transactional
    public SupplierResponse update(String id, SupplierRequest request) {
        Supplier supplier = findSupplier(id);
        if (supplierRepository.existsByNameAndIdNot(request.getName(), id))
            throw new AppException(ErrorCode.SUPPLIER_EXISTED);

        applyRequest(supplier, request);
        return toResponse(supplierRepository.save(supplier));
    }

    @Override
    @Transactional
    public void delete(String id) {
        findSupplier(id);
        if (stockEntryRepository.existsBySupplier_Id(id))
            throw new AppException(ErrorCode.SUPPLIER_IN_USE);

        supplierRepository.deleteById(id);
    }

    private Supplier findSupplier(String id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SUPPLIER_NOT_EXISTED));
    }

    private void applyRequest(Supplier supplier, SupplierRequest request) {
        supplier.setName(request.getName());
        supplier.setContactInfo(request.getContactInfo());
        supplier.setAddress(request.getAddress());
    }

    private SupplierResponse toResponse(Supplier supplier) {
        return SupplierResponse.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .contactInfo(supplier.getContactInfo())
                .address(supplier.getAddress())
                .build();
    }
}
