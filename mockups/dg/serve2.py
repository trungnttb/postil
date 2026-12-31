import http.server,functools,re
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:")
        super().end_headers()
    def do_POST(self):
        m=re.fullmatch(r'/save/([a-z0-9-]+\.png)',self.path)
        if m: open('png/'+m[1],'wb').write(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(204 if m else 400); self.end_headers()
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8794),functools.partial(H,directory='www')).serve_forever()
