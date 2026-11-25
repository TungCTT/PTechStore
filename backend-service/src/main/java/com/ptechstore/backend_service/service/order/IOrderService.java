package com.ptechstore.backend_service.service.order;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.dto.request.OrderCreationRequest;
import com.ptechstore.backend_service.dto.request.OrderReturnRequest;
import com.ptechstore.backend_service.dto.request.OrderStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderResponse;

import java.util.List;

public interface IOrderService {
    OrderResponse create(OrderCreationRequest request);
    List<OrderResponse> getAll(OrderStatus status);
    List<OrderResponse> getMyOrders();
    List<OrderResponse> getByUserId(String userId);
    OrderResponse getById(String id);
    OrderResponse getByOrderCode(String orderCode);
    OrderResponse updateStatus(String id, OrderStatusUpdateRequest request);
    OrderResponse cancelMyOrder(String id);
    OrderResponse returnMyOrder(String id, OrderReturnRequest request);
    int cancelExpiredUnpaidVnpayOrders(int expireMinutes);
}
