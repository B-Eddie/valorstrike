#!/bin/zsh
# Build one native map end to end from a Blender port (everything but PVS and code registration).
#   work/add_native_map.sh <key> <google-drive-file-id>     PY=<python with bpy 4.2 numpy scipy pillow gdown>  (see work/download_valorant_maps.py)
# Needs the key listed in work/prepare_native_maps.py (source.json + minimap.png already written by it).
# Afterwards: zsh work/pvs_all.sh <key> (GPU, ~30 min), register the key in index.html / work/*.js / server (grep -n sunset), node work/build_map_texstats.cjs.
set -e; cd "$(dirname "$0")/.."; K=$1; ID=$2; PY=${PY:-python3}
[ -f work/map-source/$K.blend ] || (cd work/map-source && $PY -c "import gdown;gdown.download(id='$ID',output='$K.blend',quiet=True)")
if [ -z "$RESUME" ] || [ ! -f models/valorant/maps/$K/navigation.json ]; then
 $PY work/export_native_map.py -- $K
 $PY work/refine_native_maps.py $K
BRIDGE=1 node work/refine_native_collision.js $K
fi
node work/build_packed_geometry.cjs $K
$PY work/build_foliage_exclude.py $K
(cd server && node build-world.cjs $K && mkdir -p public/worlds/$K && cp worlds/$K/* public/worlds/$K/ && cp ../models/valorant/maps/$K/{map,navigation,plants}.json public/worlds/$K/ && node tools/map-detail.mjs $K && node tools/map-collision-patch.mjs $K && node build-world.cjs $K && cp worlds/$K/* public/worlds/$K/)
$PY - <<PYEOF
import json,urllib.request,io
from PIL import Image
k='$K';u=json.load(open(f'models/valorant/maps/{k}/source.json'))['uuid']
api=json.load(urllib.request.urlopen('https://valorant-api.com/v1/maps/'+u))['data'];url=api['splash']
im=Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert('RGB').resize((1600,900),Image.LANCZOS)
im.save(f'models/valorant/maps/{k}/loading.jpg',quality=85,optimize=True)
json.dump({'map':api['displayName'],'source':'https://valorant-api.com/v1/maps/'+u,'image':url,'copyright':'Riot Games. Fan project. Not affiliated with Riot Games.'},open(f'models/valorant/maps/{k}/loading-source.json','w'),indent=2)
PYEOF
echo "BUILT $K"
