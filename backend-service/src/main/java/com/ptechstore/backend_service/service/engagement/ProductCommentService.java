package com.ptechstore.backend_service.service.engagement;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductCommentCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductCommentResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductComment;
import com.ptechstore.backend_service.model.ProductImage;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.ProductCommentRepository;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductCommentService {

    ProductCommentRepository productCommentRepository;
    ProductRepository productRepository;
    ProductImageRepository productImageRepository;
    UserRepository userRepository;

    @Transactional
    public ProductCommentResponse create(ProductCommentCreationRequest request) {
        User currentUser = getCurrentUser();
        String resolvedTargetId = StringUtils.hasText(request.getTargetId())
                ? request.getTargetId().trim()
                : (request.getProductId() != null ? request.getProductId().trim() : "");

        if (!StringUtils.hasText(resolvedTargetId)) {
            throw new AppException(ErrorCode.PRODUCT_NOT_EXISTED);
        }

        String trimmedContent = request.getContent() == null ? "" : request.getContent().trim();
        if (!StringUtils.hasText(trimmedContent)) {
            throw new AppException(ErrorCode.CONTENT_REQUIRED);
        }

        ProductComment parentComment = null;
        if (StringUtils.hasText(request.getParentCommentId())) {
            parentComment = productCommentRepository.findById(request.getParentCommentId().trim())
                    .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_EXISTED));
        }

        ProductComment comment = ProductComment.builder()
                .user(currentUser)
                .targetId(resolvedTargetId)
                .parentComment(parentComment)
                .content(trimmedContent)
                .status(ModerationStatus.PENDING)
                .build();

        return toResponse(productCommentRepository.save(comment));
    }

    @Transactional(readOnly = true)
    public List<ProductCommentResponse> getApprovedByProduct(String targetId) {
        return toResponses(
                productCommentRepository.findAllByTargetIdAndStatusOrderByCreatedAtDesc(targetId, ModerationStatus.APPROVED)
        );
    }

    @Transactional(readOnly = true)
    public List<ProductCommentResponse> getMyComments() {
        User currentUser = getCurrentUser();
        return toResponses(productCommentRepository.findAllByUser_IdOrderByCreatedAtDesc(currentUser.getId()));
    }

    @Transactional(readOnly = true)
    public List<ProductCommentResponse> getAllForAdmin(ModerationStatus status) {
        List<ProductComment> list = (status == null)
                ? productCommentRepository.findAllByOrderByCreatedAtDesc()
                : productCommentRepository.findAllByStatusOrderByCreatedAtDesc(status);
        return toResponses(list);
    }

    @Transactional
    public ProductCommentResponse moderate(String id, ModerationUpdateRequest request) {
        ProductComment comment = productCommentRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_EXISTED));

        User admin = getCurrentUser();
        String adminName = admin.getFullName() != null ? admin.getFullName() : admin.getEmail();

        comment.setStatus(request.getStatus());
        if (request.getAdminReply() != null) {
            String reply = request.getAdminReply().trim();
            if (StringUtils.hasText(reply)) {
                comment.setAdminReply(reply);
                comment.setAdminReplyBy(adminName);
                comment.setAdminRepliedAt(LocalDateTime.now());
            } else {
                comment.setAdminReply(null);
                comment.setAdminReplyBy(null);
                comment.setAdminRepliedAt(null);
            }
        }
        if (request.getAdminNote() != null) {
            String note = request.getAdminNote().trim();
            comment.setAdminNote(StringUtils.hasText(note) ? note : null);
        }
        comment.setModeratedBy(adminName);
        comment.setModeratedAt(LocalDateTime.now());

        return toResponse(productCommentRepository.save(comment));
    }

    @Transactional
    public void delete(String id) {
        ProductComment comment = productCommentRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_EXISTED));

        if (!isCurrentUserAdmin()) {
            User currentUser = getCurrentUser();
            if (comment.getUser() == null || !comment.getUser().getId().equals(currentUser.getId())) {
                throw new AppException(ErrorCode.UNAUTHORIZED);
            }
        }
        productCommentRepository.deleteAllByParentComment_Id(id);
        productCommentRepository.delete(comment);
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

    private List<ProductCommentResponse> toResponses(List<ProductComment> comments) {
        if (comments == null || comments.isEmpty()) {
            return List.of();
        }
        Set<String> targetIds = comments.stream()
                .map(ProductComment::getTargetId)
                .filter(StringUtils::hasText)
                .collect(Collectors.toSet());

        Map<String, Product> productMap = new HashMap<>();
        if (!targetIds.isEmpty()) {
            for (Product p : productRepository.findAllById(targetIds)) {
                if (p.getId() != null) {
                    productMap.put(p.getId(), p);
                }
            }
        }

        Map<String, String> thumbnailMap = new HashMap<>();
        if (!productMap.isEmpty()) {
            for (ProductImage img : productImageRepository.findAllByProduct_IdIn(productMap.keySet())) {
                if (img.getProduct() != null && img.getProduct().getId() != null) {
                    thumbnailMap.putIfAbsent(img.getProduct().getId(), img.getUrl());
                }
            }
        }

        return comments.stream()
                .map(c -> {
                    Product p = productMap.get(c.getTargetId());
                    String thumb = p != null ? thumbnailMap.get(p.getId()) : null;
                    return toResponse(c, p, thumb);
                })
                .toList();
    }

    private String resolveProductThumbnail(String productId) {
        List<ProductImage> images = productImageRepository.findAllByProduct_Id(productId);
        return images.isEmpty() ? null : images.get(0).getUrl();
    }

    private ProductCommentResponse toResponse(ProductComment comment) {
        String targetId = comment.getTargetId();
        Product product = StringUtils.hasText(targetId)
                ? productRepository.findById(targetId).orElse(null)
                : null;
        String thumb = product != null ? resolveProductThumbnail(product.getId()) : null;
        return toResponse(comment, product, thumb);
    }

    private ProductCommentResponse toResponse(ProductComment comment, Product product, String productThumbnail) {
        User user = comment.getUser();
        String targetId = comment.getTargetId();
        ProductComment parent = comment.getParentComment();

        return ProductCommentResponse.builder()
                .id(comment.getId())
                .targetId(targetId)
                .parentCommentId(parent != null ? parent.getId() : null)
                .productId(product != null ? product.getId() : targetId)
                .productName(product != null ? product.getName() : null)
                .productThumbnail(productThumbnail)
                .userId(user != null ? user.getId() : null)
                .userFullName(user != null ? user.getFullName() : null)
                .userEmail(user != null ? user.getEmail() : null)
                .userAvatarUrl(user != null ? user.getAvatarUrl() : null)
                .content(comment.getContent())
                .status(comment.getStatus())
                .adminReply(comment.getAdminReply())
                .adminReplyBy(comment.getAdminReplyBy())
                .adminRepliedAt(comment.getAdminRepliedAt())
                .adminNote(comment.getAdminNote())
                .moderatedBy(comment.getModeratedBy())
                .moderatedAt(comment.getModeratedAt())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }
}
