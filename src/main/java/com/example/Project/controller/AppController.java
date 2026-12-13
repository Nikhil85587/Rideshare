package com.example.Project.controller;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/")
public class AppController {
    @GetMapping("/")
    public String Main() {
        return "Main";
    }
}
