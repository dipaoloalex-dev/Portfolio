import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".pdf": "application/pdf",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
};

/**
 * Serves the repository under /Portfolio/ to mirror GitHub Pages.
 * Unknown paths return 404.html when present.
 */
export async function startServer() {
    const server = http.createServer((req, res) => {
        try {
            const url = new URL(req.url, "http://localhost");
            let pathname = decodeURIComponent(url.pathname);
            if (!pathname.startsWith("/Portfolio/") && pathname !== "/Portfolio") {
                res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
                res.end("Not found");
                return;
            }
            let rel = pathname.replace(/^\/Portfolio\/?/, "");
            if (rel === "") rel = "index.html";
            let file = path.resolve(ROOT, rel);
            if (!file.startsWith(ROOT)) {
                res.writeHead(403);
                res.end("Forbidden");
                return;
            }
            if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
                file = path.join(file, "index.html");
            }
            if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
                const notFound = path.join(ROOT, "404.html");
                if (fs.existsSync(notFound)) {
                    res.writeHead(404, { "content-type": MIME[".html"] });
                    res.end(fs.readFileSync(notFound));
                } else {
                    res.writeHead(404, { "content-type": "text/plain" });
                    res.end("Not found");
                }
                return;
            }
            const ext = path.extname(file).toLowerCase();
            const headers = { "content-type": MIME[ext] || "application/octet-stream" };
            if (req.method === "HEAD") {
                res.writeHead(200, headers);
                res.end();
                return;
            }
            res.writeHead(200, headers);
            fs.createReadStream(file).pipe(res);
        } catch (error) {
            res.writeHead(500, { "content-type": "text/plain" });
            res.end(String(error));
        }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    return {
        origin: `http://127.0.0.1:${port}`,
        base: `http://127.0.0.1:${port}/Portfolio/`,
        close: () => new Promise((resolve) => server.close(resolve)),
    };
}

export { ROOT };
