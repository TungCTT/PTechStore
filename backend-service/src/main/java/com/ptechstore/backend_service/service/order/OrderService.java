package com.ptechstore.backend_service.service.order;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.common.type.ShipmentStatus;
import com.ptechstore.backend_service.dto.request.OrderCreationRequest;
import com.ptechstore.backend_service.dto.request.OrderItemRequest;
import com.ptechstore.backend_service.dto.request.OrderReturnRequest;
import com.ptechstore.backend_service.dto.request.OrderStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderItemResponse;
import com.ptechstore.backend_service.dto.response.OrderResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.CartItem;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.OrderItem;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.Shipment;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.Voucher;
import com.ptechstore.backend_service.model.VoucherUsage;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.CartItemRepository;
import com.ptechstore.backend_service.repository.CartRepository;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.ShipmentRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import com.ptechstore.backend_service.repository.VoucherRepository;
import com.ptechstore.backend_service.repository.VoucherUsageRepository;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.service.voucher.VoucherService;
import com.ptechstore.backend_service.utility.VNPayUtil;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OrderService implements IOrderService {
    static final String CARRIER_STORE_PICKUP = "STORE_PICKUP";
    static final String CARRIER_STANDARD_DELIVERY = "STANDARD_DELIVERY";
    static final BigDecimal FREE_SHIP_THRESHOLD = new BigDecimal("300000");
    static final BigDecimal STANDARD_SHIP_FEE = new BigDecimal("30000");
    static final List<ShipmentStatus> DELIVERED_SHIPMENT_STATUSES = List.of(
            ShipmentStatus.DELIVERED,
            ShipmentStatus.RETURNED
    );

    OrderRepository orderRepository;
    OrderItemRepository orderItemRepository;
    ProductVariantRepository productVariantRepository;
    ProductRepository productRepository;
    ShipmentRepository shipmentRepository;
    UserRepository userRepository;
    UserTierRepository userTierRepository;
    CartRepository cartRepository;
    CartItemRepository cartItemRepository;
    VoucherRepository voucherRepository;
    VoucherUsageRepository voucherUsageRepository;
    IPromotionService promotionService;
    VoucherService voucherService;
    ILoyaltyPointService loyaltyPointService;
    EmailProducer emailProducer;

    @Override
    @Transactional
    public OrderResponse create(OrderCreationRequest request) {
        if (CollectionUtils.isEmpty(request.getItems()))
            throw new AppException(ErrorCode.ORDER_ITEMS_EMPTY);

        User user = resolveOrderUser(request.getUserId());

        Map<String, Integer> requestedQuantities = new TreeMap<>();
        for (OrderItemRequest itemRequest : request.getItems()) {
            if (itemRequest.getQuantity() == null || itemRequest.getQuantity() <= 0)
                throw new AppException(ErrorCode.INVALID_ORDER_QUANTITY);

            requestedQuantities.merge(itemRequest.getVariantId(), itemRequest.getQuantity(), Integer::sum);
        }

        Map<String, ProductVariant> variantsMap = new LinkedHashMap<>();
        Map<String, BigDecimal> effectivePricesMap = new LinkedHashMap<>();
        BigDecimal itemsSubtotal = BigDecimal.ZERO;

        for (Map.Entry<String, Integer> entry : requestedQuantities.entrySet()) {
            ProductVariant variant = findActiveVariantForUpdate(entry.getKey());
            int requiredQty = entry.getValue();
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();

            if (currentStock < requiredQty)
                throw new AppException(ErrorCode.OUT_OF_STOCK);

            variant.setStock(currentStock - requiredQty);
            variantsMap.put(variant.getId(), variant);

            BigDecimal effectiveUnitPrice = promotionService.calculateDiscountedPrice(variant);
            effectivePricesMap.put(variant.getId(), effectiveUnitPrice);

            BigDecimal lineSubtotal = effectiveUnitPrice.multiply(BigDecimal.valueOf(requiredQty));
            itemsSubtotal = itemsSubtotal.add(lineSubtotal);
        }

        productVariantRepository.saveAll(variantsMap.values());

        Voucher appliedVoucher = null;
        BigDecimal voucherDiscount = BigDecimal.ZERO;
        if (StringUtils.hasText(request.getVoucherCode())) {
            appliedVoucher = voucherRepository.findByCodeForUpdate(request.getVoucherCode().trim())
                    .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_EXISTED));
            voucherDiscount = voucherService.calculateAndValidateForUser(
                    appliedVoucher, user.getId(), itemsSubtotal
            );
        }

        BigDecimal baseDiscount = resolveDiscountAmount(request.getDiscountAmount(), user, itemsSubtotal);
        BigDecimal discountAmount = baseDiscount.add(voucherDiscount).min(itemsSubtotal);
        BigDecimal shippingFee = resolveShippingFee(request.getShippingFee(), request.getShippingAddress(), itemsSubtotal);
        BigDecimal totalAmount = itemsSubtotal.subtract(discountAmount).add(shippingFee);

        Order order = new Order();
        order.setOrderCode(generateUniqueOrderCode());
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentMethod(request.getPaymentMethod());
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setDiscountAmount(discountAmount);
        order.setShippingFee(shippingFee);
        order.setTotalAmount(totalAmount);
        order.setRecipientName(request.getRecipientName());
        order.setRecipientPhone(request.getRecipientPhone());
        order.setShippingAddress(request.getShippingAddress());
        order.setNote(request.getNote());

        Order savedOrder = orderRepository.save(order);

        if (appliedVoucher != null) {
            VoucherUsage voucherUsage = new VoucherUsage();
            voucherUsage.setVoucher(appliedVoucher);
            voucherUsage.setOrder(savedOrder);
            voucherUsage.setUsedAt(LocalDateTime.now());
            voucherUsageRepository.save(voucherUsage);
        }

        List<OrderItem> orderItems = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : requestedQuantities.entrySet()) {
            ProductVariant variant = variantsMap.get(entry.getKey());
            BigDecimal effectiveUnitPrice = effectivePricesMap.get(entry.getKey());
            int quantity = entry.getValue();
            BigDecimal subtotal = effectiveUnitPrice.multiply(BigDecimal.valueOf(quantity));

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setVariant(variant);
            orderItem.setItemName(variant.getProduct().getName() + " - " + variant.getSku());
            orderItem.setUnitPrice(effectiveUnitPrice);
            orderItem.setQuantity(quantity);
            orderItem.setSubtotal(subtotal);
            orderItems.add(orderItem);
        }

        List<OrderItem> savedItems = orderItemRepository.saveAll(orderItems);

        syncUserCartAfterOrder(user.getId(), requestedQuantities);

        emailProducer.sendOrderCreatedEmailEvent(savedOrder, savedItems);

        return toResponse(savedOrder, savedItems);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getAll(OrderStatus status) {
        List<Order> orders = status == null
                ? orderRepository.findAllByOrderByCreatedAtDesc()
                : orderRepository.findAllByStatusOrderByCreatedAtDesc(status);

        return toResponses(orders);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders() {
        User currentUser = getCurrentUser();
        return toResponses(orderRepository.findAllByUser_IdOrderByCreatedAtDesc(currentUser.getId()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getByUserId(String userId) {
        if (!userRepository.existsById(userId))
            throw new AppException(ErrorCode.USER_NOT_EXISTED);

        return toResponses(orderRepository.findAllByUser_IdOrderByCreatedAtDesc(userId));
    }

    @Override
    public OrderResponse getById(String id) {
        Order order = findOrder(id);
        validateOrderAccess(order);
        return toResponse(order, orderItemRepository.findAllByOrder_Id(id));
    }

    @Override
    public OrderResponse getByOrderCode(String orderCode) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
        validateOrderAccess(order);
        return toResponse(order, orderItemRepository.findAllByOrder_Id(order.getId()));
    }

    @Override
    @Transactional
    public OrderResponse updateStatus(String id, OrderStatusUpdateRequest request) {
        Order order = findOrder(id);
        List<OrderItem> orderItems = orderItemRepository.findAllByOrder_Id(id);

        OrderStatus currentStatus = order.getStatus();
        OrderStatus targetStatus = request.getStatus();
        PaymentStatus previousPaymentStatus = order.getPaymentStatus();

        validateStatusTransition(currentStatus, targetStatus);

        PaymentStatus effectivePaymentStatus = previousPaymentStatus;
        if (request.getPaymentStatus() != null) {
            effectivePaymentStatus = request.getPaymentStatus();
        } else if (targetStatus == OrderStatus.DELIVERED
                && order.getPaymentMethod() == PaymentMethod.COD
                && previousPaymentStatus == PaymentStatus.PENDING) {
            effectivePaymentStatus = PaymentStatus.PAID;
        }

        boolean isFulfillmentStatus = targetStatus == OrderStatus.PROCESSING
                || targetStatus == OrderStatus.SHIPPED
                || targetStatus == OrderStatus.DELIVERED;
        if (order.getPaymentMethod() == PaymentMethod.VNPAY
                && isFulfillmentStatus
                && effectivePaymentStatus != PaymentStatus.PAID) {
            throw new AppException(ErrorCode.ORDER_PAYMENT_REQUIRED);
        }

        if (!isRestockedStatus(currentStatus) && isRestockedStatus(targetStatus)) {
            restoreStock(orderItems);
            releaseVoucherUsage(id);
        }

        order.setStatus(targetStatus);
        order.setPaymentStatus(effectivePaymentStatus);

        Order savedOrder = orderRepository.save(order);
        syncShipmentOnStatusChange(savedOrder, targetStatus, request.getCarrier(), request.getTrackingCode());

        PaymentStatus updatedPaymentStatus = savedOrder.getPaymentStatus();
        if (previousPaymentStatus != PaymentStatus.PAID && updatedPaymentStatus == PaymentStatus.PAID) {
            loyaltyPointService.awardPointsForOrder(savedOrder);
            emailProducer.sendOrderPaidEmailEvent(savedOrder, null);
        } else if (previousPaymentStatus == PaymentStatus.PAID && updatedPaymentStatus == PaymentStatus.REFUNDED) {
            loyaltyPointService.revokePointsForOrder(savedOrder, null);
        }

        return toResponse(savedOrder, orderItems);
    }

    @Override
    @Transactional
    public OrderResponse cancelMyOrder(String id) {
        User currentUser = getCurrentUser();
        Order order = findOrder(id);

        if (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId()))
            throw new AppException(ErrorCode.UNAUTHORIZED);

        if (order.getStatus() != OrderStatus.PENDING)
            throw new AppException(ErrorCode.ORDER_CANNOT_BE_CANCELLED);

        if (order.getPaymentStatus() == PaymentStatus.PAID)
            throw new AppException(ErrorCode.ORDER_CANNOT_BE_CANCELLED);

        List<OrderItem> orderItems = orderItemRepository.findAllByOrder_Id(id);
        restoreStock(orderItems);
        releaseVoucherUsage(id);

        order.setStatus(OrderStatus.CANCELLED);
        Order savedOrder = orderRepository.save(order);
        syncShipmentOnStatusChange(savedOrder, OrderStatus.CANCELLED, null, null);
        return toResponse(savedOrder, orderItems);
    }

    @Override
    @Transactional
    public OrderResponse returnMyOrder(String id, OrderReturnRequest request) {
        User currentUser = getCurrentUser();
        Order order = findOrder(id);

        if (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId()))
            throw new AppException(ErrorCode.UNAUTHORIZED);

        if (order.getStatus() != OrderStatus.DELIVERED)
            throw new AppException(ErrorCode.ORDER_CANNOT_BE_RETURNED);

        List<OrderItem> orderItems = orderItemRepository.findAllByOrder_Id(id);
        restoreStock(orderItems);
        releaseVoucherUsage(id);

        if (request != null && StringUtils.hasText(request.getReason())) {
            String existingNote = StringUtils.hasText(order.getNote()) ? order.getNote() + " | " : "";
            order.setNote(existingNote + "Return reason: " + request.getReason().trim());
        }

        order.setStatus(OrderStatus.RETURNED);
        Order savedOrder = orderRepository.save(order);
        syncShipmentOnStatusChange(savedOrder, OrderStatus.RETURNED, null, null);
        return toResponse(savedOrder, orderItems);
    }

    @Override
    @Transactional
    public int cancelExpiredUnpaidVnpayOrders(int expireMinutes) {
        Date cutoff = Date.from(Instant.now().minus(Duration.ofMinutes(Math.max(expireMinutes, 1))));
        List<Order> expiredOrders = orderRepository
                .findAllByPaymentMethodAndStatusAndPaymentStatusAndCreatedAtBefore(
                        PaymentMethod.VNPAY,
                        OrderStatus.PENDING,
                        PaymentStatus.PENDING,
                        cutoff
                );

        int cancelledCount = 0;
        for (Order order : expiredOrders) {
            if (order.getStatus() != OrderStatus.PENDING || order.getPaymentStatus() != PaymentStatus.PENDING) {
                continue;
            }
            List<OrderItem> orderItems = orderItemRepository.findAllByOrder_Id(order.getId());
            restoreStock(orderItems);
            releaseVoucherUsage(order.getId());

            order.setStatus(OrderStatus.CANCELLED);
            order.setPaymentStatus(PaymentStatus.FAILED);
            String autoNote = "Tự động hủy do quá hạn thanh toán VNPay (" + expireMinutes + " phút)";
            order.setNote(StringUtils.hasText(order.getNote())
                    ? order.getNote() + " | " + autoNote
                    : autoNote);
            orderRepository.save(order);
            cancelledCount++;
        }
        return cancelledCount;
    }

    private Order findOrder(String id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
    }

    private ProductVariant findActiveVariantForUpdate(String variantId) {
        ProductVariant variant = productVariantRepository.findByIdForUpdate(variantId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));

        productRepository.findByIdAndStatus(variant.getProduct().getId(), ProductStatus.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        return variant;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private User resolveOrderUser(String userId) {
        if (StringUtils.hasText(userId) && isCurrentUserAdmin()) {
            return userRepository.findById(userId)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        }
        return getCurrentUser();
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null)
            return false;

        return auth.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + PredefinedRole.ADMIN_ROLE).equals(a.getAuthority())
                        || PredefinedRole.ADMIN_ROLE.equals(a.getAuthority()));
    }

    private void validateOrderAccess(Order order) {
        if (isCurrentUserAdmin())
            return;

        User currentUser = getCurrentUser();
        if (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId()))
            throw new AppException(ErrorCode.UNAUTHORIZED);
    }

    private BigDecimal resolveDiscountAmount(BigDecimal requestedDiscount, User user, BigDecimal itemsSubtotal) {
        if (requestedDiscount != null && isCurrentUserAdmin())
            return requestedDiscount;

        return userTierRepository.findByUser_Id(user.getId())
                .map(userTier -> {
                    BigDecimal rate = userTier.getTier().getDiscountRate();
                    if (rate == null || rate.compareTo(BigDecimal.ZERO) <= 0)
                        return BigDecimal.ZERO;

                    return itemsSubtotal.multiply(rate)
                            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                })
                .orElse(BigDecimal.ZERO);
    }

    private BigDecimal resolveShippingFee(BigDecimal requestedShippingFee, String shippingAddress, BigDecimal itemsSubtotal) {
        if (requestedShippingFee != null && isCurrentUserAdmin())
            return requestedShippingFee;

        if (isStorePickupAddress(shippingAddress) || itemsSubtotal.compareTo(FREE_SHIP_THRESHOLD) >= 0)
            return BigDecimal.ZERO;

        return STANDARD_SHIP_FEE;
    }

    private String generateUniqueOrderCode() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String code;
        do {
            code = "ORD-" + datePart + "-" + VNPayUtil.getRandomNumber(6);
        } while (orderRepository.existsByOrderCode(code));
        return code;
    }

    private void syncUserCartAfterOrder(String userId, Map<String, Integer> orderedQuantities) {
        cartRepository.findByUser_Id(userId).ifPresent(cart -> {
            List<CartItem> matchingCartItems = cartItemRepository
                    .findAllByCart_IdAndVariant_IdIn(cart.getId(), orderedQuantities.keySet());

            List<CartItem> toDelete = new ArrayList<>();
            List<CartItem> toUpdate = new ArrayList<>();

            for (CartItem cartItem : matchingCartItems) {
                int orderedQty = orderedQuantities.getOrDefault(cartItem.getVariant().getId(), 0);
                int remainingQty = cartItem.getQuantity() - orderedQty;
                if (remainingQty <= 0) {
                    toDelete.add(cartItem);
                } else {
                    cartItem.setQuantity(remainingQty);
                    toUpdate.add(cartItem);
                }
            }

            if (!toUpdate.isEmpty())
                cartItemRepository.saveAll(toUpdate);
            if (!toDelete.isEmpty())
                cartItemRepository.deleteAll(toDelete);
        });
    }

    private void validateStatusTransition(OrderStatus current, OrderStatus target) {
        if (current == target)
            return;

        if (current == OrderStatus.CANCELLED || current == OrderStatus.RETURNED)
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);

        if (current == OrderStatus.DELIVERED && target != OrderStatus.RETURNED)
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
    }

    private boolean isRestockedStatus(OrderStatus status) {
        return status == OrderStatus.CANCELLED || status == OrderStatus.RETURNED;
    }

    private void restoreStock(List<OrderItem> orderItems) {
        Map<String, Integer> quantitiesToRestore = new TreeMap<>();
        for (OrderItem item : orderItems) {
            quantitiesToRestore.merge(item.getVariant().getId(), item.getQuantity(), Integer::sum);
        }

        List<ProductVariant> variantsToUpdate = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : quantitiesToRestore.entrySet()) {
            ProductVariant variant = productVariantRepository.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            variant.setStock(currentStock + entry.getValue());
            variantsToUpdate.add(variant);
        }

        productVariantRepository.saveAll(variantsToUpdate);
    }

    private void releaseVoucherUsage(String orderId) {
        voucherUsageRepository.findByOrder_Id(orderId)
                .ifPresent(voucherUsageRepository::delete);
    }

    private boolean isStorePickup(Order order) {
        return isStorePickupAddress(order.getShippingAddress());
    }

    private boolean isStorePickupAddress(String shippingAddress) {
        return shippingAddress != null
                && shippingAddress.trim().toLowerCase(Locale.ROOT).startsWith("nhận tại cửa hàng");
    }

    private String resolveCarrier(String requestedCarrier, String existingCarrier, Order order) {
        if (StringUtils.hasText(requestedCarrier)) {
            return requestedCarrier.trim();
        }
        if (StringUtils.hasText(existingCarrier)) {
            return existingCarrier;
        }
        return isStorePickup(order) ? CARRIER_STORE_PICKUP : CARRIER_STANDARD_DELIVERY;
    }

    private Shipment initActiveShipment(Order order, Shipment latestShipment) {
        if (latestShipment != null && latestShipment.getStatus() != ShipmentStatus.FAILED) {
            return latestShipment;
        }
        Shipment shipment = new Shipment();
        shipment.setOrder(order);
        return shipment;
    }

    private void applyCarrierAndTracking(Shipment shipment, String carrier, String trackingCode, Order order) {
        shipment.setCarrier(resolveCarrier(carrier, shipment.getCarrier(), order));
        if (StringUtils.hasText(trackingCode)) {
            shipment.setTrackingCode(trackingCode.trim());
        }
    }

    private void syncShipmentOnStatusChange(Order order, OrderStatus targetStatus, String carrier, String trackingCode) {
        Shipment latestShipment = shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId())
                .orElse(null);

        switch (targetStatus) {
            case PROCESSING -> {
                if (latestShipment == null || latestShipment.getStatus() == ShipmentStatus.FAILED) {
                    Shipment shipment = initActiveShipment(order, latestShipment);
                    shipment.setStatus(ShipmentStatus.PREPARING);
                    applyCarrierAndTracking(shipment, carrier, trackingCode, order);
                    shipmentRepository.save(shipment);
                } else if (latestShipment.getStatus() == ShipmentStatus.PREPARING
                        && (StringUtils.hasText(carrier) || StringUtils.hasText(trackingCode))) {
                    applyCarrierAndTracking(latestShipment, carrier, trackingCode, order);
                    shipmentRepository.save(latestShipment);
                }
            }
            case SHIPPED -> {
                Shipment shipment = initActiveShipment(order, latestShipment);
                applyCarrierAndTracking(shipment, carrier, trackingCode, order);
                shipment.setStatus(ShipmentStatus.SHIPPED);
                if (shipment.getShippedAt() == null) {
                    shipment.setShippedAt(LocalDateTime.now());
                }
                shipmentRepository.save(shipment);
            }
            case DELIVERED -> {
                Shipment shipment = initActiveShipment(order, latestShipment);
                applyCarrierAndTracking(shipment, carrier, trackingCode, order);
                shipment.setStatus(ShipmentStatus.DELIVERED);
                LocalDateTime now = LocalDateTime.now();
                if (shipment.getShippedAt() == null) {
                    shipment.setShippedAt(now);
                }
                // Preserve initial delivery timestamp if the order is updated again later (e.g., paymentStatus change)
                if (shipment.getDeliveredAt() == null) {
                    shipment.setDeliveredAt(now);
                }
                shipmentRepository.save(shipment);
            }
            case RETURNED -> {
                if (latestShipment != null) {
                    latestShipment.setStatus(ShipmentStatus.RETURNED);
                    shipmentRepository.save(latestShipment);
                }
            }
            case CANCELLED -> {
                if (latestShipment != null
                        && latestShipment.getStatus() != ShipmentStatus.DELIVERED
                        && latestShipment.getStatus() != ShipmentStatus.RETURNED) {
                    latestShipment.setStatus(ShipmentStatus.FAILED);
                    shipmentRepository.save(latestShipment);
                }
            }
            default -> {
                // PENDING, CONFIRMED do not create or modify Shipment records
            }
        }
    }

    private List<OrderResponse> toResponses(List<Order> orders) {
        if (orders == null || orders.isEmpty()) {
            return List.of();
        }

        java.util.Set<String> orderIds = orders.stream()
                .map(Order::getId)
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        // Batch 1: OrderItems + ProductVariant
        java.util.Map<String, List<OrderItem>> itemsByOrder = new java.util.HashMap<>();
        for (OrderItem item : orderItemRepository.findAllByOrder_IdIn(orderIds)) {
            if (item.getOrder() != null && item.getOrder().getId() != null) {
                itemsByOrder.computeIfAbsent(item.getOrder().getId(), k -> new ArrayList<>()).add(item);
            }
        }

        // Batch 2: VoucherUsage + Voucher
        java.util.Map<String, String> voucherCodeByOrder = new java.util.HashMap<>();
        for (VoucherUsage vu : voucherUsageRepository.findAllByOrder_IdIn(orderIds)) {
            if (vu.getOrder() != null && vu.getOrder().getId() != null && vu.getVoucher() != null) {
                voucherCodeByOrder.putIfAbsent(vu.getOrder().getId(), vu.getVoucher().getCode());
            }
        }

        // Batch 3: Shipments (already ordered by createdAt DESC)
        java.util.Map<String, Shipment> latestShipmentByOrder = new java.util.HashMap<>();
        java.util.Map<String, LocalDateTime> deliveredAtByOrder = new java.util.HashMap<>();
        for (Shipment s : shipmentRepository.findAllByOrder_IdInOrderByCreatedAtDesc(orderIds)) {
            if (s.getOrder() == null || s.getOrder().getId() == null) continue;
            String oid = s.getOrder().getId();
            latestShipmentByOrder.putIfAbsent(oid, s);
            if (s.getDeliveredAt() != null && DELIVERED_SHIPMENT_STATUSES.contains(s.getStatus())) {
                deliveredAtByOrder.merge(oid, s.getDeliveredAt(),
                        (existing, candidate) -> candidate.isAfter(existing) ? candidate : existing);
            }
        }

        return orders.stream()
                .map(order -> buildOrderResponse(
                        order,
                        itemsByOrder.getOrDefault(order.getId(), List.of()),
                        voucherCodeByOrder.get(order.getId()),
                        latestShipmentByOrder.get(order.getId()),
                        deliveredAtByOrder.get(order.getId())
                ))
                .toList();
    }

    private OrderResponse toResponse(Order order, List<OrderItem> items) {
        String voucherCode = voucherUsageRepository.findByOrder_Id(order.getId())
                .map(vu -> vu.getVoucher().getCode())
                .orElse(null);

        LocalDateTime deliveredAt = shipmentRepository
                .findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                        order.getId(), DELIVERED_SHIPMENT_STATUSES)
                .map(Shipment::getDeliveredAt)
                .orElse(null);

        Shipment latestShipment = shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId())
                .orElse(null);

        return buildOrderResponse(order, items, voucherCode, latestShipment, deliveredAt);
    }

    private OrderResponse buildOrderResponse(
            Order order,
            List<OrderItem> items,
            String voucherCode,
            Shipment latestShipment,
            LocalDateTime deliveredAt) {
        List<OrderItemResponse> itemResponses = items.stream()
                .map(this::toItemResponse)
                .toList();

        return OrderResponse.builder()
                .id(order.getId())
                .orderCode(order.getOrderCode())
                .userId(order.getUser() != null ? order.getUser().getId() : null)
                .userFullName(order.getUser() != null ? order.getUser().getFullName() : null)
                .status(order.getStatus())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .shipmentStatus(latestShipment != null ? latestShipment.getStatus() : null)
                .carrier(latestShipment != null ? latestShipment.getCarrier() : null)
                .trackingCode(latestShipment != null ? latestShipment.getTrackingCode() : null)
                .shippedAt(latestShipment != null ? latestShipment.getShippedAt() : null)
                .deliveredAt(deliveredAt)
                .voucherCode(voucherCode)
                .discountAmount(order.getDiscountAmount())
                .shippingFee(order.getShippingFee())
                .totalAmount(order.getTotalAmount())
                .recipientName(order.getRecipientName())
                .recipientPhone(order.getRecipientPhone())
                .shippingAddress(order.getShippingAddress())
                .note(order.getNote())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .items(itemResponses)
                .build();
    }

    private OrderItemResponse toItemResponse(OrderItem item) {
        return OrderItemResponse.builder()
                .id(item.getId())
                .orderId(item.getOrder().getId())
                .variantId(item.getVariant().getId())
                .sku(item.getVariant().getSku())
                .itemName(item.getItemName())
                .imageUrl(item.getVariant().getImageUrl())
                .unitPrice(item.getUnitPrice())
                .quantity(item.getQuantity())
                .subtotal(item.getSubtotal())
                .build();
    }
}
