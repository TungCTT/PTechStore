package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.model.ProductComment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductCommentRepository extends JpaRepository<ProductComment, String> {
    @EntityGraph(attributePaths = {"user", "parentComment"})
    List<ProductComment> findAllByTargetIdAndStatusOrderByCreatedAtDesc(String targetId, ModerationStatus status);

    @EntityGraph(attributePaths = {"user", "parentComment"})
    List<ProductComment> findAllByUser_IdOrderByCreatedAtDesc(String userId);

    @EntityGraph(attributePaths = {"user", "parentComment"})
    List<ProductComment> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"user", "parentComment"})
    List<ProductComment> findAllByStatusOrderByCreatedAtDesc(ModerationStatus status);

    void deleteAllByParentComment_Id(String parentCommentId);
}
