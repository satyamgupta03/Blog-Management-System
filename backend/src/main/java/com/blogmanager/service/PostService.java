package com.blogmanager.service;

import com.blogmanager.dto.request.CreatePostRequest;
import com.blogmanager.dto.request.UpdatePostRequest;
import com.blogmanager.dto.response.PageResponse;
import com.blogmanager.dto.response.PostResponse;
import com.blogmanager.entity.Post;
import com.blogmanager.exception.AccessDeniedException;
import com.blogmanager.exception.DuplicateResourceException;
import com.blogmanager.exception.ResourceNotFoundException;
import com.blogmanager.repository.CommentRepository;
import com.blogmanager.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class PostService {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;

    public PostResponse createPost(CreatePostRequest request, String authorId, String authorUsername) {
        String slug = generateSlug(request.getTitle());
        if (postRepository.existsBySlug(slug)) {
            slug = slug + "-" + System.currentTimeMillis();
        }

        Post post = Post.builder()
                .title(request.getTitle())
                .slug(slug)
                .content(request.getContent())
                .excerpt(request.getExcerpt())
                .coverImageUrl(request.getCoverImageUrl())
                .authorId(authorId)
                .authorUsername(authorUsername)
                .status(request.getStatus() != null ? request.getStatus() : Post.PostStatus.DRAFT)
                .tags(request.getTags() != null ? request.getTags() : List.of())
                .categories(request.getCategories() != null ? request.getCategories() : List.of())
                .build();

        if (post.getStatus() == Post.PostStatus.PUBLISHED) {
            post.setPublishedAt(LocalDateTime.now());
        }

        post = postRepository.save(post);
        return toResponse(post);
    }

    public PostResponse getPostById(String id) {
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", id));
        post.setViewCount(post.getViewCount() + 1);
        postRepository.save(post);
        return toResponse(post);
    }

    public PostResponse getPostBySlug(String slug) {
        Post post = postRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", slug));
        post.setViewCount(post.getViewCount() + 1);
        postRepository.save(post);
        return toResponse(post);
    }

    public PageResponse<PostResponse> getPublishedPosts(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("publishedAt").descending());
        Page<Post> postPage = postRepository.findByStatus(Post.PostStatus.PUBLISHED, pageable);
        return toPageResponse(postPage);
    }

    public PageResponse<PostResponse> getPostsByAuthor(String authorId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Post> postPage = postRepository.findByAuthorId(authorId, pageable);
        return toPageResponse(postPage);
    }

    public PageResponse<PostResponse> getAllPosts(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Post> postPage = postRepository.findAll(pageable);
        return toPageResponse(postPage);
    }

    public PageResponse<PostResponse> getPostsByTag(String tag, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("publishedAt").descending());
        Page<Post> postPage = postRepository.findByTagsContaining(tag, pageable);
        return toPageResponse(postPage);
    }

    public PageResponse<PostResponse> getPostsByCategory(String category, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("publishedAt").descending());
        Page<Post> postPage = postRepository.findByCategoriesContaining(category, pageable);
        return toPageResponse(postPage);
    }

    public List<PostResponse> getTrendingPosts() {
        return postRepository.findTop5ByStatusOrderByViewCountDesc(Post.PostStatus.PUBLISHED)
                .stream().map(this::toResponse).toList();
    }

    public PostResponse updatePost(String postId, UpdatePostRequest request, String currentUserId, boolean isAdmin) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        if (!post.getAuthorId().equals(currentUserId) && !isAdmin) {
            throw new AccessDeniedException("You don't have permission to edit this post");
        }

        if (request.getTitle() != null) {
            post.setTitle(request.getTitle());
            String newSlug = generateSlug(request.getTitle());
            if (!newSlug.equals(post.getSlug()) && postRepository.existsBySlug(newSlug)) {
                newSlug = newSlug + "-" + System.currentTimeMillis();
            }
            post.setSlug(newSlug);
        }
        if (request.getContent() != null) post.setContent(request.getContent());
        if (request.getExcerpt() != null) post.setExcerpt(request.getExcerpt());
        if (request.getCoverImageUrl() != null) post.setCoverImageUrl(request.getCoverImageUrl());
        if (request.getTags() != null) post.setTags(request.getTags());
        if (request.getCategories() != null) post.setCategories(request.getCategories());

        if (request.getStatus() != null) {
            if (request.getStatus() == Post.PostStatus.PUBLISHED && post.getPublishedAt() == null) {
                post.setPublishedAt(LocalDateTime.now());
            }
            post.setStatus(request.getStatus());
        }

        post = postRepository.save(post);
        return toResponse(post);
    }

    public void deletePost(String postId, String currentUserId, boolean isAdmin) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        if (!post.getAuthorId().equals(currentUserId) && !isAdmin) {
            throw new AccessDeniedException("You don't have permission to delete this post");
        }
        commentRepository.deleteAllByPostId(postId);
        postRepository.deleteById(postId);
    }

    public PostResponse likePost(String postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        post.setLikeCount(post.getLikeCount() + 1);
        post = postRepository.save(post);
        return toResponse(post);
    }

    private String generateSlug(String title) {
        String normalized = Normalizer.normalize(title, Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        return pattern.matcher(normalized)
                .replaceAll("")
                .toLowerCase(Locale.ENGLISH)
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("[\\s-]+", "-")
                .replaceAll("^-|-$", "");
    }

    private PostResponse toResponse(Post post) {
        long commentCount = commentRepository.countByPostId(post.getId());
        return PostResponse.builder()
                .id(post.getId())
                .title(post.getTitle())
                .slug(post.getSlug())
                .content(post.getContent())
                .excerpt(post.getExcerpt())
                .coverImageUrl(post.getCoverImageUrl())
                .authorId(post.getAuthorId())
                .authorUsername(post.getAuthorUsername())
                .status(post.getStatus())
                .tags(post.getTags())
                .categories(post.getCategories())
                .viewCount(post.getViewCount())
                .likeCount(post.getLikeCount())
                .commentCount(commentCount)
                .publishedAt(post.getPublishedAt())
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .build();
    }

    private PageResponse<PostResponse> toPageResponse(Page<Post> page) {
        return PageResponse.<PostResponse>builder()
                .content(page.getContent().stream().map(this::toResponse).toList())
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .first(page.isFirst())
                .last(page.isLast())
                .build();
    }
}
