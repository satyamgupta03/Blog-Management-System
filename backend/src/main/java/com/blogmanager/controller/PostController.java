package com.blogmanager.controller;

import com.blogmanager.dto.request.CreatePostRequest;
import com.blogmanager.dto.request.UpdatePostRequest;
import com.blogmanager.dto.response.ApiResponse;
import com.blogmanager.dto.response.PageResponse;
import com.blogmanager.dto.response.PostResponse;
import com.blogmanager.dto.response.UserResponse;
import com.blogmanager.service.PostService;
import com.blogmanager.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
@Tag(name = "Posts", description = "Blog post management")
public class PostController {

    private final PostService postService;
    private final UserService userService;

    @GetMapping
    @Operation(summary = "Get all published posts")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getPublishedPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPublishedPosts(page, size)));
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Get all posts (Admin only)")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getAllPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(postService.getAllPosts(page, size)));
    }

    @GetMapping("/trending")
    @Operation(summary = "Get trending posts")
    public ResponseEntity<ApiResponse<List<PostResponse>>> getTrendingPosts() {
        return ResponseEntity.ok(ApiResponse.success(postService.getTrendingPosts()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get post by ID")
    public ResponseEntity<ApiResponse<PostResponse>> getPostById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPostById(id)));
    }

    @GetMapping("/slug/{slug}")
    @Operation(summary = "Get post by slug")
    public ResponseEntity<ApiResponse<PostResponse>> getPostBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPostBySlug(slug)));
    }

    @GetMapping("/tag/{tag}")
    @Operation(summary = "Get posts by tag")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getPostsByTag(
            @PathVariable String tag,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPostsByTag(tag, page, size)));
    }

    @GetMapping("/category/{category}")
    @Operation(summary = "Get posts by category")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getPostsByCategory(
            @PathVariable String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPostsByCategory(category, page, size)));
    }

    @GetMapping("/author/{authorId}")
    @Operation(summary = "Get posts by author")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getPostsByAuthor(
            @PathVariable String authorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPostsByAuthor(authorId, page, size)));
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Create a new post")
    public ResponseEntity<ApiResponse<PostResponse>> createPost(
            @Valid @RequestBody CreatePostRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        PostResponse post = postService.createPost(request, user.getId(), user.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(post, "Post created successfully"));
    }

    @PutMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Update a post")
    public ResponseEntity<ApiResponse<PostResponse>> updatePost(
            @PathVariable String id,
            @Valid @RequestBody UpdatePostRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        PostResponse post = postService.updatePost(id, request, user.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success(post, "Post updated successfully"));
    }

    @DeleteMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Delete a post")
    public ResponseEntity<ApiResponse<Void>> deletePost(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        postService.deletePost(id, user.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success(null, "Post deleted successfully"));
    }

    @PostMapping("/{id}/like")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Like a post")
    public ResponseEntity<ApiResponse<PostResponse>> likePost(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(postService.likePost(id), "Post liked"));
    }

    @GetMapping("/my-posts")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Get current user's posts")
    public ResponseEntity<ApiResponse<PageResponse<PostResponse>>> getMyPosts(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        UserResponse user = userService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(postService.getPostsByAuthor(user.getId(), page, size)));
    }
}
