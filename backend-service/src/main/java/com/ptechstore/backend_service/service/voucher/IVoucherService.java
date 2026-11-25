package com.ptechstore.backend_service.service.voucher;

import com.ptechstore.backend_service.dto.request.VoucherRequest;
import com.ptechstore.backend_service.dto.response.VoucherApplyResponse;
import com.ptechstore.backend_service.dto.response.VoucherResponse;
import com.ptechstore.backend_service.model.Voucher;

import java.math.BigDecimal;
import java.util.List;

public interface IVoucherService {
    VoucherResponse create(VoucherRequest request);
    List<VoucherResponse> getAll();
    List<VoucherResponse> getAvailableVouchers();
    VoucherResponse collectVoucher(String code);
    List<VoucherResponse> getMyVouchers();
    VoucherResponse getById(String id);
    VoucherResponse getByCode(String code);
    VoucherResponse update(String id, VoucherRequest request);
    void delete(String id);
    VoucherApplyResponse previewDiscount(String code, BigDecimal itemsSubtotal);
    BigDecimal calculateVoucherDiscount(Voucher voucher, BigDecimal itemsSubtotal);
}
