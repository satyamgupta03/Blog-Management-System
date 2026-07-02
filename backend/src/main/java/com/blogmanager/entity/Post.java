package com.blogmanager.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "posts")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Post {

    @Id
    private String id;

    private String title;

    @Indexed(unique = true)
    private String slug;

    private String content;

    private String excerpt;

    private String coverImageUrl;

    private String authorId;

    private String authorUsername;

    @Builder.Default
    private PostStatus status = PostStatus.DRAFT;

    @Builder.Default
    private List<String> tags = new ArrayList<>();

    @Builder.Default
    private List<String> categories = new ArrayList<>();

    @Builder.Default
    private int viewCount = 0;

    @Builder.Default
    private int likeCount = 0;

    private LocalDateTime publishedAt;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    public enum PostStatus {
        DRAFT, PUBLISHED, ARCHIVED
    }
}
