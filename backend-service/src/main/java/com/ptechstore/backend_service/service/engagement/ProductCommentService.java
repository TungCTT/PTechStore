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
import java.util.List;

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
        return productCommentRepository
                .findAllByTargetIdAndStatusOrderByCreatedAtDesc(targetId, ModerationStatus.APPROVED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductCommentResponse> getMyComments() {
        User currentUser = getCurrentUser();
        return productCommentRepository.findAllByUser_IdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductCommentResponse> getAllForAdmin(ModerationStatus status) {
        List<ProductComment> list = (status == null)
                ? productCommentRepository.findAllByOrderByCreatedAtDesc()
                : productCommentRepository.findAllByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(this::toResponse).toList();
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

    private String resolveProductThumbnail(String productId) {
        List<ProductImage> images = productImageRepository.findAllByProduct_Id(productId);
        return images.isEmpty() ? null : images.get(0).getUrl();
    }

    private ProductCommentResponse toResponse(ProductComment comment) {
        User user = comment.getUser();
        String targetId = comment.getTargetId();
        Product product = StringUtils.hasText(targetId)
                ? productRepository.findById(targetId).orElse(null)
                : null;
        ProductComment parent = comment.getParentComment();

        return ProductCommentResponse.builder()
                .id(comment.getId())
                .targetId(targetId)
                .parentCommentId(parent != null ? parent.getId() : null)
                .productId(product != null ? product.getId() : targetId)
                .productName(product != null ? product.getName() : null)
                .productThumbnail(product != null ? resolveProductThumbnail(product.getId()) : null)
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
