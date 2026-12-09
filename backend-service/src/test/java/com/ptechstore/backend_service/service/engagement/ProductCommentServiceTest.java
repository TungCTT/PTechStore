package com.ptechstore.backend_service.service.engagement;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductCommentCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductCommentResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductComment;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.ProductCommentRepository;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductCommentServiceTest {

    @Mock
    private ProductCommentRepository productCommentRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductImageRepository productImageRepository;
    @Mock
    private UserRepository userRepository;

    private ProductCommentService commentService;

    @BeforeEach
    void setUp() {
        commentService = new ProductCommentService(
                productCommentRepository,
                productRepository,
                productImageRepository,
                userRepository
        );
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@ptechstore.com", null, List.of())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Nguyen Van A");
        return u;
    }

    @Test
    void create_rootAndReplyComment_savesPendingStatus() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = new Product();
        product.setId("prod-1");
        product.setName("MacBook Pro");

        ProductComment parent = ProductComment.builder()
                .id("c-parent").user(user).targetId("prod-1").content("Co hang khong?").status(ModerationStatus.APPROVED).build();

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(productCommentRepository.findById("c-parent")).thenReturn(Optional.of(parent));
        when(productCommentRepository.save(any(ProductComment.class))).thenAnswer(inv -> {
            ProductComment c = inv.getArgument(0);
            c.setId("c-reply");
            return c;
        });
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(productImageRepository.findAllByProduct_Id("prod-1")).thenReturn(List.of());

        ProductCommentResponse res = commentService.create(ProductCommentCreationRequest.builder()
                .productId("prod-1")
                .parentCommentId("c-parent")
                .content("  Minh cung dang quan tam  ")
                .build());

        assertEquals("c-reply", res.getId());
        assertEquals("c-parent", res.getParentCommentId());
        assertEquals(ModerationStatus.PENDING, res.getStatus());
        assertEquals("Minh cung dang quan tam", res.getContent());
    }

    @Test
    void create_whenBlankContentOrMissingTarget_throwsExceptions() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));

        assertEquals(ErrorCode.PRODUCT_NOT_EXISTED,
                assertThrows(AppException.class, () -> commentService.create(
                        ProductCommentCreationRequest.builder().content("Hi").build())).getErrorCode());

        assertEquals(ErrorCode.CONTENT_REQUIRED,
                assertThrows(AppException.class, () -> commentService.create(
                        ProductCommentCreationRequest.builder().productId("prod-1").content("   ").build())).getErrorCode());
    }

    @Test
    void moderate_getApproved_getMyComments_andDelete() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = new Product();
        product.setId("prod-1");
        product.setName("MacBook Pro");

        ProductComment comment = ProductComment.builder()
                .id("c-1").user(user).targetId("prod-1").content("Hoi bao hanh").status(ModerationStatus.PENDING).build();

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(productCommentRepository.findById("c-1")).thenReturn(Optional.of(comment));
        when(productCommentRepository.save(any(ProductComment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(productImageRepository.findAllByProduct_Id("prod-1")).thenReturn(List.of());

        ProductCommentResponse moderated = commentService.moderate("c-1", ModerationUpdateRequest.builder()
                .status(ModerationStatus.APPROVED)
                .adminReply("Bao hanh chinh hang 12 thang a!")
                .build());
        assertEquals(ModerationStatus.APPROVED, moderated.getStatus());
        assertEquals("Bao hanh chinh hang 12 thang a!", moderated.getAdminReply());

        when(productCommentRepository.findAllByTargetIdAndStatusOrderByCreatedAtDesc("prod-1", ModerationStatus.APPROVED))
                .thenReturn(List.of(comment));
        when(productCommentRepository.findAllByUser_IdOrderByCreatedAtDesc("user-1"))
                .thenReturn(List.of(comment));
        when(productRepository.findAllById(any())).thenReturn(List.of(product));
        when(productImageRepository.findAllByProduct_IdIn(any())).thenReturn(List.of());

        assertEquals(1, commentService.getApprovedByProduct("prod-1").size());
        assertEquals(1, commentService.getMyComments().size());

        commentService.delete("c-1");
        verify(productCommentRepository).deleteAllByParentComment_Id("c-1");
        verify(productCommentRepository).delete(comment);
    }

    @Test
    void delete_whenOwnedByAnotherUser_throwsUnauthorized() {
        User currentUser = buildUser("user-1", "customer@ptechstore.com");
        User otherUser = buildUser("user-2", "other@ptechstore.com");
        ProductComment otherComment = ProductComment.builder()
                .id("c-other").user(otherUser).targetId("prod-1").content("Hi").build();

        when(userRepository.findByEmail(currentUser.getEmail())).thenReturn(Optional.of(currentUser));
        when(productCommentRepository.findById("c-other")).thenReturn(Optional.of(otherComment));

        AppException ex = assertThrows(AppException.class, () -> commentService.delete("c-other"));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }
}
