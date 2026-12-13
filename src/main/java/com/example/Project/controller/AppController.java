package com.example.Project.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Serves the React app (built into classpath:/static by `npm run build` in frontend/).
 * Each client-side route forwards to index.html so a page reload or a shared link works.
 * Keep this list in sync with the routes in frontend/src/App.tsx and with SecurityConfig.
 */
@Controller
public class AppController {
    public static final String[] SPA_ROUTES = {
            "/", "/login", "/register", "/verify", "/offer", "/my-rides", "/ride/{id}", "/account"
    };

    @GetMapping({"/", "/login", "/register", "/verify", "/offer", "/my-rides", "/ride/{id}", "/account"})
    public String app() {
        return "forward:/index.html";
    }
}
