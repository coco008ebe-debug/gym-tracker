"""Read-only public HTTP verification; no account or user data is accessed."""
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError
import time, hashlib
root = Path(__file__).resolve().parents[1]
url = "https://coco008ebe-debug.github.io/gym-tracker/"
assets = {"index.html":"?verify=8102","boot.js":"boot.js?v=103","app.js":"app.js?v=103","style.css":"style.css?v=103","sw.js":"sw.js?verify=8102","manifest.webmanifest":"manifest.webmanifest"}
for file, path in assets.items():
    expected = (root/file).read_bytes()
    error = None
    for attempt in range(5):
        try:
            with urlopen(Request(url+path,headers={"Cache-Control":"no-cache","User-Agent":"GymTracker-release-verifier/8.10.2"}),timeout=15) as response:
                actual = response.read()
                assert response.status == 200
                assert hashlib.sha256(actual).digest() == hashlib.sha256(expected).digest(), "public content differs from tested commit"
                print("PASS HTTP 200 and exact content:",file,flush=True)
                error = None
                break
        except (URLError,AssertionError,TimeoutError) as exc:
            error=exc
            if attempt < 4: time.sleep(3)
    if error is not None: raise error
assert b"v:'8.10.2'" in (root/"app.js").read_bytes()
assert b"gym-v103" in (root/"sw.js").read_bytes()
print("PASS version and PWA cache match the tested release",flush=True)
