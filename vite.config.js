import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                index: resolve(__dirname, "index.html"),
                learn: resolve(__dirname, "learn.html"),
                main: resolve(__dirname, "main.html"),
                login: resolve(__dirname, "login.html"),
                profile: resolve(__dirname, "profile.html"),
                favourite: resolve(__dirname, "favorite.html")
            }
        }
    }
});
