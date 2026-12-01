package com.ptechstore.backend_service.service.engagement;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductReviewCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductReviewResponse;
import com.ptechstore.backend_service.dto.response.ProductReviewSummaryResponse;
import com.ptechstore.backend_service.dto.response.ReviewEligibilityResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.OrderItem;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductImage;
import com.ptechstore.backend_service.model.ProductReview;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductReviewRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductReviewService {

    ProductReviewRepository productReviewRepository;
    ProductRepository productRepository;
    ProductImageRepository productImageRepository;
    OrderItemRepository orderItemRepository;
    UserRepository userRepository;

    @Transactional
    public ProductReviewResponse create(ProductReviewCreationRequest request) {
        User currentUser = getCurrentUser();
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        String trimmedContent = request.getContent() == null ? "" : request.getContent().trim();
        if (!StringUtils.hasText(trimmedContent)) {
            throw new AppException(ErrorCode.CONTENT_REQUIRED);
        }
        if (request.getRating() == null || request.getRating() < 1 || request.getRating() > 5) {
            throw new AppException(ErrorCode.INVALID_RATING);
        }

        OrderItem matchedOrderItem = resolveOrderItem(currentUser.getId(), product.getId(), request.getOrderItemId());
        if (matchedOrderItem == null) {
            throw new AppException(ErrorCode.REVIEW_PURCHASE_REQUIRED);
        }
        String trimmedImageUrl = request.getImageUrl() == null ? null : request.getImageUrl().trim();

        ProductReview review = ProductReview.builder()
                .user(currentUser)
                .product(product)
                .orderItem(matchedOrderItem)
                .rating(request.getRating())
                .content(trimmedContent)
                .imageUrl(StringUtils.hasText(trimmedImageUrl) ? trimmedImageUrl : null)
                .status(ModerationStatus.PENDING)
                .build();

        return toResponse(productReviewRepository.save(review));
    }

    @Transactional(readOnly = true)
    public ProductReviewSummaryResponse getApprovedByProduct(String productId) {
        List<ProductReview> approved = productReviewRepository
                .findAllByProduct_IdAndStatusOrderByCreatedAtDesc(productId, ModerationStatus.APPROVED);

        Map<Integer, Long> ratingCounts = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            ratingCounts.put(star, 0L);
        }

        long sum = 0;
        for (ProductReview r : approved) {
            int star = r.getRating() != null ? r.getRating() : 5;
            sum += star;
            ratingCounts.computeIfPresent(star, (k, v) -> v + 1);
        }

        double avg = approved.isEmpty()
                ? 0.0
                : Math.round(((double) sum / approved.size()) * 10.0) / 10.0;

        List<ProductReviewResponse> responses = toResponses(approved);

        return ProductReviewSummaryResponse.builder()
                .averageRating(avg)
                .totalReviews(approved.size())
                .ratingCounts(ratingCounts)
                .reviews(responses)
                .build();
    }

    @Transactional(readOnly = true)
    public ReviewEligibilityResponse checkEligibility(String productId) {
        User currentUser = getCurrentUser();
        OrderItem matchedOrderItem = resolveOrderItem(currentUser.getId(), productId, null);
        if (matchedOrderItem == null) {
            return ReviewEligibilityResponse.builder()
                    .eligible(false)
                    .orderItemId(null)
                    .reason("Chỉ khách hàng đã mua và nhận hàng thành công sản phẩm này mới có thể đánh giá.")
                    .build();
        }
        return ReviewEligibilityResponse.builder()
                .eligible(true)
                .orderItemId(matchedOrderItem.getId())
                .reason(null)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ProductReviewResponse> getMyReviews() {
        User currentUser = getCurrentUser();
        return toResponses(productReviewRepository.findAllByUser_IdOrderByCreatedAtDesc(currentUser.getId()));
    }

    @Transactional(readOnly = true)
    public List<ProductReviewResponse> getAllForAdmin(ModerationStatus status) {
        List<ProductReview> list = (status == null)
                ? productReviewRepository.findAllByOrderByCreatedAtDesc()
                : productReviewRepository.findAllByStatusOrderByCreatedAtDesc(status);
        return toResponses(list);
    }

    @Transactional
    @CacheEvict(
            cacheNames = {CacheConfig.PRODUCTS, CacheConfig.PRODUCT_FEATURED, CacheConfig.PRODUCT_RELATED},
            allEntries = true
    )
    public ProductReviewResponse moderate(String id, ModerationUpdateRequest request) {
        ProductReview review = productReviewRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        User admin = getCurrentUser();
        review.setStatus(request.getStatus());
        if (request.getAdminReply() != null) {
            String reply = request.getAdminReply().trim();
            review.setAdminReply(StringUtils.hasText(reply) ? reply : null);
        }
        if (request.getAdminNote() != null) {
            String note = request.getAdminNote().trim();
            review.setAdminNote(StringUtils.hasText(note) ? note : null);
        }
        review.setModeratedBy(admin.getFullName() != null ? admin.getFullName() : admin.getEmail());
        review.setModeratedAt(LocalDateTime.now());

        return toResponse(productReviewRepository.save(review));
    }

    @Transactional
    @CacheEvict(
            cacheNames = {CacheConfig.PRODUCTS, CacheConfig.PRODUCT_FEATURED, CacheConfig.PRODUCT_RELATED},
            allEntries = true
    )
    public void delete(String id) {
        ProductReview review = productReviewRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        if (!isCurrentUserAdmin()) {
            User currentUser = getCurrentUser();
            if (review.getUser() == null || !review.getUser().getId().equals(currentUser.getId())) {
                throw new AppException(ErrorCode.UNAUTHORIZED);
            }
        }
        productReviewRepository.delete(review);
    }

    private OrderItem resolveOrderItem(String userId, String productId, String requestedOrderItemId) {
        if (StringUtils.hasText(requestedOrderItemId)) {
            OrderItem item = orderItemRepository.findById(requestedOrderItemId.trim()).orElse(null);
            if (item != null
                    && item.getOrder() != null
                    && item.getOrder().getUser() != null
                    && userId.equals(item.getOrder().getUser().getId())
                    && item.getVariant() != null
                    && item.getVariant().getProduct() != null
                    && productId.equals(item.getVariant().getProduct().getId())) {
                return item;
            }
        }
        return orderItemRepository
                .findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                        userId,
                        OrderStatus.DELIVERED,
                        productId
                )
                .orElse(null);
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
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

    private List<ProductReviewResponse> toResponses(List<ProductReview> reviews) {
        if (reviews == null || reviews.isEmpty()) {
            return List.of();
        }
        Set<String> productIds = reviews.stream()
                .map(ProductReview::getProduct)
                .filter(Objects::nonNull)
                .map(Product::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<String, String> thumbnailMap = buildThumbnailMap(productIds);
        return reviews.stream()
                .map(r -> {
                    String pid = r.getProduct() != null ? r.getProduct().getId() : null;
                    return toResponse(r, pid != null ? thumbnailMap.get(pid) : null);
                })
                .toList();
    }

    private Map<String, String> buildThumbnailMap(Set<String> productIds) {
        if (productIds == null || productIds.isEmpty()) {
            return Map.of();
        }
        Map<String, String> map = new HashMap<>();
        for (ProductImage img : productImageRepository.findAllByProduct_IdIn(productIds)) {
            if (img.getProduct() != null && img.getProduct().getId() != null) {
                map.putIfAbsent(img.getProduct().getId(), img.getUrl());
            }
        }
        return map;
    }

    private String resolveProductThumbnail(String productId) {
        List<ProductImage> images = productImageRepository.findAllByProduct_Id(productId);
        return images.isEmpty() ? null : images.get(0).getUrl();
    }

    private ProductReviewResponse toResponse(ProductReview review) {
        Product product = review.getProduct();
        String thumb = product != null ? resolveProductThumbnail(product.getId()) : null;
        return toResponse(review, thumb);
    }

    private ProductReviewResponse toResponse(ProductReview review, String productThumbnail) {
        Product product = review.getProduct();
        User user = review.getUser();
        OrderItem orderItem = review.getOrderItem();
        return ProductReviewResponse.builder()
                .id(review.getId())
                .productId(product != null ? product.getId() : null)
                .productName(product != null ? product.getName() : null)
                .productThumbnail(productThumbnail)
                .orderItemId(orderItem != null ? orderItem.getId() : null)
                .userId(user != null ? user.getId() : null)
                .userFullName(user != null ? user.getFullName() : null)
                .userEmail(user != null ? user.getEmail() : null)
                .userAvatarUrl(user != null ? user.getAvatarUrl() : null)
                .rating(review.getRating())
                .content(review.getContent())
                .imageUrl(review.getImageUrl())
                .verifiedPurchase(orderItem != null)
                .status(review.getStatus())
                .adminReply(review.getAdminReply())
                .adminNote(review.getAdminNote())
                .moderatedBy(review.getModeratedBy())
                .moderatedAt(review.getModeratedAt())
                .createdAt(review.getCreatedAt())
                .updatedAt(review.getUpdatedAt())
                .build();
    }
}
