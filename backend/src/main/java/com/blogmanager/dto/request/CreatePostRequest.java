package com.blogmanager.dto.request;

import com.blogmanager.entity.Post;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CreatePostRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    @NotBlank(message = "Content is required")
    private String content;

    @Size(max = 500, message = "Excerpt must not exceed 500 characters")
    private String excerpt;

    private String coverImageUrl;

    private Post.PostStatus status = Post.PostStatus.DRAFT;

    private List<String> tags;

    private List<String> categories;
}
