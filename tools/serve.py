"""Al Labina design site: local dev server (what launch.json starts).

Usage: python tools/serve.py PORT   (run from the site folder; serves that folder)

Why not `python -m http.server`: on Windows it listens with a queue of 5 connections and resets the rest.
One page asks for 70+ files at once (icons, photos, fonts), and two tabs or a screenshot run at the same time
make it worse: 60 parallel requests lost 12. The lost icons showed up as broken-image frames,
for example the lines across the phone menu on 7/12/2026. Same server, with a queue of 256.
"""
import contextlib
import http.server
import socket
import sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True
    address_family = socket.AF_INET6  # '::' + dual stack, like `python -m http.server`: localhost and 127.0.0.1 both work

    def server_bind(self):
        with contextlib.suppress(Exception):
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()

    def handle_error(self, request, client_address):
        # a browser that cancels a download (page left, image no longer needed) is normal: no traceback
        if isinstance(sys.exc_info()[1], ConnectionError):
            return
        super().handle_error(request, client_address)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5500
    with Server(('::', port), http.server.SimpleHTTPRequestHandler) as httpd:
        print(f'Serving the design site on http://localhost:{port}/ (queue {Server.request_queue_size})', flush=True)
        with contextlib.suppress(KeyboardInterrupt):
            httpd.serve_forever()
