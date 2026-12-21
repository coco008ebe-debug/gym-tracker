"""Shared, isolated static application fixture. No remote account or service."""
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'test-results'
OUT.mkdir(exist_ok=True)
VERSION = re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'", (ROOT / 'app.js').read_text(encoding='utf-8')).group(1)
URL = 'http://127.0.0.1:8910/'
seed = {
    'program': [{'day': day, 'name': 'Séance test', 'ex': [{'id': 'smith', 'n': 'Développé incliné Smith', 's': 2, 'r': '8–12', 't': 60}]} for day in ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']],
    'history': [], 'weights': [], 'food': [], 'draft': None,
    'profile': {'name': 'Fixture MOTION', 'setupComplete': True, 'motionTermsV1': True, 'seenVersion': VERSION, 'motion': False, 'sound': False, 'celebrations': False, 'goal': 'Force', 'level': 'Débutant'}
}

def initial_storage():
    return 'if(!localStorage.getItem("gym-v1")){localStorage.setItem("gym-v1", ' + json.dumps(json.dumps(seed, ensure_ascii=False)) + ');localStorage.setItem("motion.social.rules.v1.guest","yes");localStorage.setItem("motion.coach.prevention.v3.guest","1");localStorage.setItem("gym-motion-film-v10-hide:guest","yes")}'

def serve(route):
    if not route.request.url.startswith(URL):
        return route.abort()
    path = (ROOT / unquote(urlsplit(route.request.url).path).lstrip('/')).resolve()
    if not path.is_relative_to(ROOT):
        return route.fulfill(status=403, body='Forbidden')
    if path.is_dir():
        path /= 'index.html'
    if path.is_file():
        return route.fulfill(path=str(path))
    return route.fulfill(status=404, body='Missing static asset')
