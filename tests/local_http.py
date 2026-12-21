"""A real HTTP server for service-worker tests, reliable on Windows and CI."""
import json
import os
import subprocess
from pathlib import Path

class LocalHTTP:
    def __init__(self):
        server = Path(__file__).with_name('static_server.cjs')
        self.process = subprocess.Popen(['node', str(server)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
        line = self.process.stdout.readline()
        if not line:
            raise RuntimeError('Local HTTP server failed: ' + self.process.stderr.read())
        self.server_port = json.loads(line)['port']

    def shutdown(self):
        if self.process.poll() is None:
            self.process.terminate()
        self.process.wait(timeout=10)
        self.process.stdout.close()
        self.process.stderr.close()
