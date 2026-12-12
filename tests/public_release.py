"""Read-only public HTTP verification; no account or user data is accessed."""
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError
import time, hashlib
root = Path(__file__).resolve().parents[1]
url = "https://coco008ebe-debug.github.io/gym-tracker/"
assets = {"index.html":"?verify=8103","boot.js":"boot.js?v=109","app.js":"app.js?v=109","style.css":"style.css?v=109","sw.js":"sw.js?verify=8103","manifest.webmanifest":"manifest.webmanifest"}
for file, path in assets.items():
    expected = (root/file).read_bytes()
    error = None
    for attempt in range(5):
        try:
            with urlopen(Request(url+path,headers={"Cache-Control":"no-cache","User-Agent":"GymTracker-release-verifier/8.10.3"}),timeout=15) as response:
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
assert b"v:'8.10.3'" in (root/"app.js").read_bytes()
assert b"gym-v109" in (root/"sw.js").read_bytes()
print("PASS version and PWA cache match the tested release",flush=True)

# Production gateway smoke: publishable key only, no account, no private data.
import json, re
from urllib.error import HTTPError
source=(root/"app.js").read_text()
api=re.search(r"var gymApi='([^']+)'",source).group(1)
key=re.search(r"gymKey='([^']+)'",source).group(1)
assert api=="https://xnvzenrgbemvvoijpxzu.supabase.co" and key.startswith("sb_publishable_")
for rpc,body in [("gym_cloud_read",{"p_known":None,"p_metadata_only":True}),("gym_cloud_write",{"p_expected":0,"p_patch":{}})]:
    try:
        with urlopen(Request(api+"/rest/v1/rpc/"+rpc,data=json.dumps(body).encode(),headers={"apikey":key,"Content-Type":"application/json"},method="POST"),timeout=15) as response:
            raise AssertionError("Anonymous request unexpectedly succeeded: "+rpc)
    except HTTPError as exc:
        data=json.loads(exc.read())
        assert exc.code in (401,403) and data.get("code") in ("42501","28000","PGRST301","PGRST302"), (rpc,exc.code,data.get("code"))
        print("PASS real gateway rejects anonymous "+rpc,flush=True)
