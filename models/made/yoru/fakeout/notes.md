# Yoru - Fakeout (C)

## The real ability
- Key: C (Basic). Yoru sends a fake copy of himself running forward (2 charges). It looks like Yoru, has a glowing blue energy look, and pops or gets shot.
- Look: a Yoru-shaped figure made of deep blue energy with a brighter electric-blue outline, his spiky jacket collar and coat tails, a white-blue oni mask with dark eye slits and fangs, and blue onibi flame wisps around the shoulders, head and feet. In the showcase it runs toward the player.
- Colour: deep navy body (#030c3c), electric blue emissive (#0a24b8, #2f80ff), bright cyan-blue flames, white-blue mask.

## What I built
- `fakeout.glb`, 2036 tris, 0.14 MB, origin between the feet, about 1.8 m tall (with flames and hair up to 2.05 m). The figure faces +Z and is posed mid-run: left arm forward, right arm back, right leg kicked back, torso leaning forward.
- Body built from low-poly cylinders/spheres (torso, hips, arms, legs, shoulder pads, collar, jacket tails, hair spikes, feet).
- Canvas-drawn oni mask on a plane at the face (white-blue mask, dark brows/eyes/nose, fangs, forehead crest), glowing, alpha-tested.
- 11 blue onibi flame cones on shoulders, back, head and legs, two mask horns, and a faint blue capsule aura.

## What still looks off
- The model is a stylised low-poly figure, not Yoru's sculpted character mesh: it reads as a blue energy mannequin with his mask, collar and coat tails. It is clearly a decoy shape but not an exact Yoru silhouette.
- The real decoy has Yoru's full outfit detail (jacket pattern, hands, shoes, hair) drawn in glowing blue lines; mine has simple blocky limbs and a single white mask plate.
- No run animation is included (single static running pose). The real decoy moves and leaves blue trails.
- Flames are static cones, not the animated flickering onibi flame of the real effect.

## Refs used (in `refs/`)
- `Fakeout_Image.png` (wiki ability page image)
- `Fakeout_icon.png`, `Yoru_Artwork.jpg`
- `Fakeout_Showcase.mp4` frames: 0.82 s, 1.13 s, 1.43 s, 1.74 s (decoy running - used on the left of preview.png), 2.05 s, 2.67 s
- `showcase_contact_sheet.jpg` (16 frames), `showcase_info.json`
