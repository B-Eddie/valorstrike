#!/bin/sh
# Fetch the reference movement clip used by movement-values.md (one ~20 MB file, not the video library).
set -e
cd "$(dirname "$0")"
curl -s 'https://api.streamable.com/videos/bu7ua2' -o s.json
python3 -c "import json,urllib.request;d=json.load(open('s.json'));urllib.request.urlretrieve(d['files']['mp4']['url'],'clip.mp4');print('clip.mp4')"
