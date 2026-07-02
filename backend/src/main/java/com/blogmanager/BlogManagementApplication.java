package com.blogmanager;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@SpringBootApplication
@EnableMongoAuditing
public class BlogManagementApplication {
    public static void main(String[] args) {
        SpringApplication.run(BlogManagementApplication.class, args);
    }
}
