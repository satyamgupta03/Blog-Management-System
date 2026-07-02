package com.blogmanager.dto.request;

import com.blogmanager.entity.Post;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class UpdatePostRequest {

    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    private String content;

    @Size(max = 500, message = "Excerpt must not exceed 500 characters")
    private String excerpt;

    private String coverImageUrl;

    private Post.PostStatus status;

    private List<String> tags;

    private List<String> categories;
}
