package com.blogmanager.dto.response;

import com.blogmanager.entity.Post;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostResponse {
    private String id;
    private String title;
    private String slug;
    private String content;
    private String excerpt;
    private String coverImageUrl;
    private String authorId;
    private String authorUsername;
    private Post.PostStatus status;
    private List<String> tags;
    private List<String> categories;
    private int viewCount;
    private int likeCount;
    private long commentCount;
    private LocalDateTime publishedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
