package com.blogmanager.controller;

import com.blogmanager.dto.request.CreateCommentRequest;
import com.blogmanager.dto.response.ApiResponse;
import com.blogmanager.dto.response.CommentResponse;
import com.blogmanager.dto.response.PageResponse;
import com.blogmanager.dto.response.UserResponse;
import com.blogmanager.exception.AccessDeniedException;
import com.blogmanager.service.CommentService;
import com.blogmanager.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
@Tag(name = "Comments", description = "Comment management")
public class CommentController {

    private final CommentService commentService;
    private final UserService userService;

    @GetMapping
    @Operation(summary = "Get comments for a post")
    public ResponseEntity<ApiResponse<PageResponse<CommentResponse>>> getComments(
            @PathVariable String postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(commentService.getCommentsByPost(postId, page, size)));
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Add a comment to a post")
    public ResponseEntity<ApiResponse<CommentResponse>> createComment(
            @PathVariable String postId,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        CommentResponse comment = commentService.createComment(postId, request, user.getId(), user.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(comment, "Comment added"));
    }

    @DeleteMapping("/{commentId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Delete a comment")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable String postId,
            @PathVariable String commentId,
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        commentService.deleteComment(commentId, user.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success(null, "Comment deleted"));
    }
}
