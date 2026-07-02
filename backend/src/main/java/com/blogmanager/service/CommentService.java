package com.blogmanager.service;

import com.blogmanager.dto.request.CreateCommentRequest;
import com.blogmanager.dto.response.CommentResponse;
import com.blogmanager.dto.response.PageResponse;
import com.blogmanager.entity.Comment;
import com.blogmanager.exception.AccessDeniedException;
import com.blogmanager.exception.ResourceNotFoundException;
import com.blogmanager.repository.CommentRepository;
import com.blogmanager.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;

    public CommentResponse createComment(String postId, CreateCommentRequest request,
                                         String authorId, String authorUsername) {
        if (!postRepository.existsById(postId)) {
            throw new ResourceNotFoundException("Post", "id", postId);
        }

        Comment comment = Comment.builder()
                .postId(postId)
                .authorId(authorId)
                .authorUsername(authorUsername)
                .content(request.getContent())
                .parentCommentId(request.getParentCommentId())
                .approved(true)
                .build();

        comment = commentRepository.save(comment);
        return toResponse(comment);
    }

    public PageResponse<CommentResponse> getCommentsByPost(String postId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").ascending());
        Page<Comment> commentPage = commentRepository.findByPostId(postId, pageable);
        return PageResponse.<CommentResponse>builder()
                .content(commentPage.getContent().stream().map(this::toResponse).toList())
                .page(commentPage.getNumber())
                .size(commentPage.getSize())
                .totalElements(commentPage.getTotalElements())
                .totalPages(commentPage.getTotalPages())
                .first(commentPage.isFirst())
                .last(commentPage.isLast())
                .build();
    }

    public void deleteComment(String commentId, String currentUserId, boolean isAdmin) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));
        if (!comment.getAuthorId().equals(currentUserId) && !isAdmin) {
            throw new AccessDeniedException("You don't have permission to delete this comment");
        }
        commentRepository.deleteById(commentId);
    }

    private CommentResponse toResponse(Comment comment) {
        return CommentResponse.builder()
                .id(comment.getId())
                .postId(comment.getPostId())
                .authorId(comment.getAuthorId())
                .authorUsername(comment.getAuthorUsername())
                .content(comment.getContent())
                .parentCommentId(comment.getParentCommentId())
                .approved(comment.isApproved())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }
}
