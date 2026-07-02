package com.blogmanager.repository;

import com.blogmanager.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PostRepository extends MongoRepository<Post, String> {
    Optional<Post> findBySlug(String slug);
    Page<Post> findByStatus(Post.PostStatus status, Pageable pageable);
    Page<Post> findByAuthorId(String authorId, Pageable pageable);
    Page<Post> findByStatusAndAuthorId(Post.PostStatus status, String authorId, Pageable pageable);
    Page<Post> findByTagsContaining(String tag, Pageable pageable);
    Page<Post> findByCategoriesContaining(String category, Pageable pageable);
    boolean existsBySlug(String slug);
    List<Post> findTop5ByStatusOrderByViewCountDesc(Post.PostStatus status);
}
