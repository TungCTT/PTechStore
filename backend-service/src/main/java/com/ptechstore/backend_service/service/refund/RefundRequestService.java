package com.ptechstore.backend_service.service.refund;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.common.type.RefundStatus;
import com.ptechstore.backend_service.common.type.ShipmentStatus;
import com.ptechstore.backend_service.dto.request.RefundRequestCreationRequest;
import com.ptechstore.backend_service.dto.request.RefundStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderItemResponse;
import com.ptechstore.backend_service.dto.response.RefundEligibilityResponse;
import com.ptechstore.backend_service.dto.response.RefundRequestResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.OrderItem;
import com.ptechstore.backend_service.model.Payment;
import com.ptechstore.backend_service.model.RefundRequest;
import com.ptechstore.backend_service.model.Shipment;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.PaymentRepository;
import com.ptechstore.backend_service.repository.RefundRequestRepository;
import com.ptechstore.backend_service.repository.ShipmentRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.utility.VNPayUtil;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RefundRequestService implements IRefundRequestService {
    static final List<RefundStatus> ACTIVE_REFUND_STATUSES = List.of(
            RefundStatus.PENDING,
            RefundStatus.APPROVED,
            RefundStatus.REFUNDED
    );
    static final List<ShipmentStatus> DELIVERED_SHIPMENT_STATUSES = List.of(
            ShipmentStatus.DELIVERED,
            ShipmentStatus.RETURNED
    );
    static final Pattern VN_PHONE_PATTERN = Pattern.compile("^(\\+84\\d{9,10}|\\d{9,11})$");
    static final DateTimeFormatter DATE_DISPLAY_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    RefundRequestRepository refundRequestRepository;
    OrderRepository orderRepository;
    OrderItemRepository orderItemRepository;
    PaymentRepository paymentRepository;
    ShipmentRepository shipmentRepository;
    UserRepository userRepository;
    ILoyaltyPointService loyaltyPointService;

    @NonFinal
    @Value("${refund.window-days:7}")
    int refundWindowDays;

    @Override
    public RefundEligibilityResponse checkEligibility(String orderCode) {
        User currentUser = getCurrentUser();
        boolean isAdmin = isCurrentUserAdmin();

        Optional<Order> orderOpt = findOrderByCodeFlexible(orderCode);
        if (orderOpt.isEmpty()) {
            return ineligibleNotFound();
        }

        Order order = orderOpt.get();
        if (!isAdmin && (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId()))) {
            return ineligibleNotFound();
        }

        return evaluateEligibility(order, currentUser);
    }

    @Override
    @Transactional
    public RefundRequestResponse create(RefundRequestCreationRequest request) {
        User currentUser = getCurrentUser();
        boolean isAdmin = isCurrentUserAdmin();

        Order order = findOrderByCodeFlexible(request.getOrderCode())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));

        if (!isAdmin && (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId()))) {
            throw new AppException(ErrorCode.ORDER_NOT_EXISTED);
        }

        RefundEligibilityResponse eligibility = evaluateEligibility(order, currentUser);
        if (!eligibility.isEligible()) {
            throw new AppException(ErrorCode.valueOf(eligibility.getIneligibleCode()));
        }

        String normalizedPhone = normalizePhone(request.getContactPhone());
        if (!StringUtils.hasText(normalizedPhone) || !VN_PHONE_PATTERN.matcher(normalizedPhone).matches()) {
            throw new AppException(ErrorCode.PHONE_INVALID);
        }

        String cleanReason = request.getReason() == null ? "" : request.getReason().trim();
        if (!StringUtils.hasText(cleanReason)) {
            throw new AppException(ErrorCode.REFUND_REASON_REQUIRED);
        }

        User ticketUser = order.getUser() != null ? order.getUser() : currentUser;
        Payment paidPayment = paymentRepository
                .findFirstByOrder_IdAndStatusOrderByPaidAtDesc(order.getId(), PaymentStatus.PAID)
                .orElse(null);

        RefundRequest refundRequest = new RefundRequest();
        refundRequest.setTicketCode(generateUniqueTicketCode());
        refundRequest.setOrder(order);
        refundRequest.setPayment(paidPayment);
        refundRequest.setUser(ticketUser);
        refundRequest.setRefundAmount(order.getTotalAmount());
        refundRequest.setPaymentMethod(order.getPaymentMethod());
        refundRequest.setContactPhone(normalizedPhone);
        refundRequest.setReason(cleanReason);
        refundRequest.setStatus(RefundStatus.PENDING);

        RefundRequest saved = refundRequestRepository.save(refundRequest);
        return toResponse(saved);
    }

    @Override
    public List<RefundRequestResponse> getMyRequests() {
        User currentUser = getCurrentUser();
        return refundRequestRepository.findAllByUser_IdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<RefundRequestResponse> getAll(RefundStatus status) {
        List<RefundRequest> requests = status == null
                ? refundRequestRepository.findAllByOrderByCreatedAtDesc()
                : refundRequestRepository.findAllByStatusOrderByCreatedAtDesc(status);

        return requests.stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public RefundRequestResponse getById(String id) {
        RefundRequest refundRequest = findRefundRequest(id);
        validateAccess(refundRequest);
        return toResponse(refundRequest);
    }

    @Override
    @Transactional
    public RefundRequestResponse updateStatus(String id, RefundStatusUpdateRequest request) {
        RefundRequest refundRequest = findRefundRequest(id);
        RefundStatus currentStatus = refundRequest.getStatus();
        RefundStatus targetStatus = request.getStatus();

        validateStatusTransition(currentStatus, targetStatus);

        refundRequest.setStatus(targetStatus);
        if (request.getAdminNote() != null) {
            String trimmedNote = request.getAdminNote().trim();
            refundRequest.setAdminNote(trimmedNote.isEmpty() ? null : trimmedNote);
        }
        refundRequest.setProcessedBy(getCurrentUserEmail());
        refundRequest.setProcessedAt(LocalDateTime.now());

        boolean completedRefund = targetStatus == RefundStatus.REFUNDED && currentStatus != RefundStatus.REFUNDED;
        if (completedRefund) {
            Order order = refundRequest.getOrder();
            order.setPaymentStatus(PaymentStatus.REFUNDED);
            order.setStatus(OrderStatus.RETURNED);
            orderRepository.save(order);

            Payment payment = refundRequest.getPayment();
            if (payment != null) {
                payment.setStatus(PaymentStatus.REFUNDED);
                paymentRepository.save(payment);
            }

            shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId())
                    .ifPresent(shipment -> {
                        shipment.setStatus(ShipmentStatus.RETURNED);
                        shipmentRepository.save(shipment);
                    });
        }

        RefundRequest savedRefundRequest = refundRequestRepository.save(refundRequest);
        if (completedRefund) {
            loyaltyPointService.revokePointsForOrder(savedRefundRequest.getOrder(), savedRefundRequest);
        }

        return toResponse(savedRefundRequest);
    }

    @Override
    @Transactional
    public RefundRequestResponse cancelMyRequest(String id) {
        User currentUser = getCurrentUser();
        RefundRequest refundRequest = findRefundRequest(id);

        if (refundRequest.getUser() == null || !refundRequest.getUser().getId().equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        if (refundRequest.getStatus() != RefundStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_REFUND_STATUS_TRANSITION);
        }

        refundRequest.setStatus(RefundStatus.CANCELLED);
        refundRequest.setProcessedBy(currentUser.getEmail());
        refundRequest.setProcessedAt(LocalDateTime.now());

        return toResponse(refundRequestRepository.save(refundRequest));
    }

    private RefundEligibilityResponse ineligibleNotFound() {
        return RefundEligibilityResponse.builder()
                .eligible(false)
                .ineligibleCode(ErrorCode.ORDER_NOT_EXISTED.name())
                .message("Không tìm thấy đơn hàng phù hợp trong tài khoản của bạn.")
                .refundWindowDays(refundWindowDays)
                .build();
    }

    private RefundEligibilityResponse evaluateEligibility(Order order, User fallbackUser) {
        List<OrderItem> items = orderItemRepository.findAllByOrder_Id(order.getId());
        List<String> itemsSummary = items.stream()
                .map(item -> item.getItemName() + " x" + item.getQuantity())
                .toList();

        LocalDateTime deliveredAt = getDeliveredAt(order.getId());
        User owner = order.getUser() != null ? order.getUser() : fallbackUser;
        boolean hasUserPhone = owner != null && StringUtils.hasText(owner.getPhone());
        String suggestedPhone = hasUserPhone ? owner.getPhone().trim() : order.getRecipientPhone();
        String phoneSource = hasUserPhone ? "USER_PROFILE" : "ORDER_RECIPIENT";

        RefundEligibilityResponse.RefundEligibilityResponseBuilder baseBuilder = RefundEligibilityResponse.builder()
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .orderStatus(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .paymentMethod(order.getPaymentMethod())
                .totalAmount(order.getTotalAmount())
                .deliveredAt(deliveredAt)
                .refundWindowDays(refundWindowDays)
                .suggestedPhone(suggestedPhone)
                .phoneSource(phoneSource)
                .itemsSummary(itemsSummary);

        Optional<RefundRequest> activeOpt = refundRequestRepository
                .findFirstByOrder_IdAndStatusInOrderByCreatedAtDesc(order.getId(), ACTIVE_REFUND_STATUSES);
        if (activeOpt.isPresent()) {
            RefundRequest active = activeOpt.get();
            return baseBuilder
                    .eligible(false)
                    .ineligibleCode(ErrorCode.REFUND_REQUEST_ALREADY_EXISTS.name())
                    .existingTicketCode(active.getTicketCode())
                    .existingTicketStatus(active.getStatus())
                    .message("Đơn hàng " + order.getOrderCode() + " đã có phiếu yêu cầu hoàn tiền "
                            + active.getTicketCode() + " (trạng thái: " + active.getStatus() + ").")
                    .build();
        }

        if (order.getPaymentStatus() == PaymentStatus.REFUNDED || order.getStatus() == OrderStatus.RETURNED) {
            return baseBuilder
                    .eligible(false)
                    .ineligibleCode(ErrorCode.REFUND_ORDER_ALREADY_REFUNDED.name())
                    .message("Đơn hàng " + order.getOrderCode() + " đã được hoàn trả hoặc hoàn tiền trước đó.")
                    .build();
        }

        if (order.getStatus() != OrderStatus.DELIVERED || order.getPaymentStatus() != PaymentStatus.PAID) {
            return baseBuilder
                    .eligible(false)
                    .ineligibleCode(ErrorCode.REFUND_ORDER_NOT_ELIGIBLE.name())
                    .message("Đơn hàng " + order.getOrderCode()
                            + " chưa đủ điều kiện hoàn tiền (trạng thái đơn: " + order.getStatus()
                            + ", trạng thái thanh toán: " + order.getPaymentStatus()
                            + "). Chỉ hỗ trợ tạo yêu cầu hoàn tiền cho đơn đã giao thành công và đã thanh toán.")
                    .build();
        }

        if (deliveredAt == null) {
            return baseBuilder
                    .eligible(false)
                    .ineligibleCode(ErrorCode.REFUND_DELIVERY_DATE_MISSING.name())
                    .message("Đơn hàng " + order.getOrderCode()
                            + " chưa ghi nhận ngày giao hàng trong dữ liệu vận chuyển để đối chiếu thời hạn hoàn tiền.")
                    .build();
        }

        LocalDateTime refundDeadline = deliveredAt.plusDays(refundWindowDays);
        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(refundDeadline)) {
            return baseBuilder
                    .eligible(false)
                    .ineligibleCode(ErrorCode.REFUND_WINDOW_EXPIRED.name())
                    .refundDeadline(refundDeadline)
                    .daysRemaining(0L)
                    .message("Đơn hàng " + order.getOrderCode() + " đã quá hạn yêu cầu hoàn tiền ("
                            + refundWindowDays + " ngày kể từ ngày giao "
                            + deliveredAt.format(DATE_DISPLAY_FMT) + ").")
                    .build();
        }

        long daysRemaining = Math.max(0L, ChronoUnit.DAYS.between(now, refundDeadline));
        return baseBuilder
                .eligible(true)
                .refundDeadline(refundDeadline)
                .daysRemaining(daysRemaining)
                .message("Đơn hàng " + order.getOrderCode() + " đủ điều kiện tạo yêu cầu hoàn tiền.")
                .build();
    }

    private void validateStatusTransition(RefundStatus current, RefundStatus target) {
        if (current == target) {
            return;
        }
        if (current == RefundStatus.PENDING && (target == RefundStatus.APPROVED
                || target == RefundStatus.REJECTED || target == RefundStatus.CANCELLED)) {
            return;
        }
        if (current == RefundStatus.APPROVED && (target == RefundStatus.REFUNDED
                || target == RefundStatus.REJECTED || target == RefundStatus.CANCELLED)) {
            return;
        }
        throw new AppException(ErrorCode.INVALID_REFUND_STATUS_TRANSITION);
    }

    private Optional<Order> findOrderByCodeFlexible(String orderCode) {
        if (!StringUtils.hasText(orderCode)) {
            return Optional.empty();
        }
        String trimmed = orderCode.trim();
        Optional<Order> exact = orderRepository.findByOrderCode(trimmed);
        if (exact.isPresent()) {
            return exact;
        }
        String upper = trimmed.toUpperCase(Locale.ROOT);
        if (!upper.equals(trimmed)) {
            return orderRepository.findByOrderCode(upper);
        }
        return Optional.empty();
    }

    private LocalDateTime getDeliveredAt(String orderId) {
        return shipmentRepository
                .findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                        orderId, DELIVERED_SHIPMENT_STATUSES)
                .map(Shipment::getDeliveredAt)
                .orElse(null);
    }

    private String normalizePhone(String phone) {
        return phone == null ? "" : phone.trim().replaceAll("[\\s.-]", "");
    }

    private String generateUniqueTicketCode() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String code;
        do {
            code = "REF-" + datePart + "-" + VNPayUtil.getRandomNumber(6);
        } while (refundRequestRepository.existsByTicketCode(code));
        return code;
    }

    private RefundRequest findRefundRequest(String id) {
        return refundRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.REFUND_REQUEST_NOT_EXISTED));
    }

    private void validateAccess(RefundRequest refundRequest) {
        if (isCurrentUserAdmin()) {
            return;
        }
        User currentUser = getCurrentUser();
        if (refundRequest.getUser() == null || !refundRequest.getUser().getId().equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
    }

    private String getCurrentUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private User getCurrentUser() {
        return userRepository.findByEmail(getCurrentUserEmail())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + PredefinedRole.ADMIN_ROLE).equals(a.getAuthority())
                        || PredefinedRole.ADMIN_ROLE.equals(a.getAuthority()));
    }

    private RefundRequestResponse toResponse(RefundRequest refundRequest) {
        Order order = refundRequest.getOrder();
        Payment payment = refundRequest.getPayment();
        User user = refundRequest.getUser();

        List<OrderItemResponse> itemResponses = orderItemRepository.findAllByOrder_Id(order.getId()).stream()
                .map(item -> OrderItemResponse.builder()
                        .id(item.getId())
                        .orderId(order.getId())
                        .variantId(item.getVariant().getId())
                        .sku(item.getVariant().getSku())
                        .itemName(item.getItemName())
                        .imageUrl(item.getVariant().getImageUrl())
                        .unitPrice(item.getUnitPrice())
                        .quantity(item.getQuantity())
                        .subtotal(item.getSubtotal())
                        .build())
                .toList();

        return RefundRequestResponse.builder()
                .id(refundRequest.getId())
                .ticketCode(refundRequest.getTicketCode())
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .orderStatus(order.getStatus())
                .orderPaymentStatus(order.getPaymentStatus())
                .paymentId(payment != null ? payment.getId() : null)
                .transactionCode(payment != null ? payment.getTransactionCode() : null)
                .userId(user != null ? user.getId() : null)
                .userFullName(user != null ? user.getFullName() : null)
                .userEmail(user != null ? user.getEmail() : null)
                .refundAmount(refundRequest.getRefundAmount())
                .paymentMethod(refundRequest.getPaymentMethod())
                .contactPhone(refundRequest.getContactPhone())
                .reason(refundRequest.getReason())
                .status(refundRequest.getStatus())
                .adminNote(refundRequest.getAdminNote())
                .processedBy(refundRequest.getProcessedBy())
                .processedAt(refundRequest.getProcessedAt())
                .deliveredAt(getDeliveredAt(order.getId()))
                .orderItems(itemResponses)
                .createdAt(refundRequest.getCreatedAt())
                .updatedAt(refundRequest.getUpdatedAt())
                .build();
    }
}
