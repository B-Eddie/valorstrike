Agent portrait artwork cropped from the official 2D agent art (painted full-body illustration, transparent
background) of each agent, taken from the Valorant public asset API (`fullPortrait`). Each file is a
256x256 head-and-shoulders square: the head comes from a face detection pass (YuNet on the painted art,
alpha-shape fallback for masked and helmed agents such as Omen, KAY/O and Cypher, one hand-set box for
Vyse whose art is a back view), then a fixed square crop is resized down. `work/portrait2d_crop.py`
rebuilds the whole set from `local/riot-assets/agents/<agent>_full.png`.

These are bundled locally for the in-match HUD, scoreboard, kill feed and observer panel, so no runtime
request to a third-party asset host is needed. Character artwork belongs to Riot Games, as with the agent
model assets in the parent directory.
