package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentService implements IPaymentService {

    @Override
    PaymentResponse create(PaymentRequest request){

    }
}
