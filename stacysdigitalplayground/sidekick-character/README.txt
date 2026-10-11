SIDEKICK CHARACTER — stacysdigitalplayground.com

What it is:
Sidekick is the animated AI-companion mascot on the marketing site
homepage hero, paying off the hero copy's "an AI sidekick that
actually gets it." A small, cute, soft matte-vinyl-toy-style 3D
character. AI-generated (Higgsfield, GPT Image 2.5), not hand-illustrated
or vector.

Design direction:
Soft matte-plastic "designer toy" finish — rounded body, big glossy
eyes with catchlights, a single antenna with a glowing tip, a glowing
chest light. Warm studio lighting, centered composition, transparent
background.

Colors (from app/lib/brand.ts, shared across SDP apps):
#A599AE body (textLight)
#D4A0FF antenna tip / chest light (neonPurple)
#F7B5D6 / #FFB8D9 mouth (pink / pinkBright)
#08080F pupils (bg)

Poses (PNG/, each 1024x1024, transparent background):
sidekick-idle.png        resting pose, forward-facing
sidekick-look-left.png   head/eyes turned left
sidekick-look-right.png  head/eyes turned right
sidekick-look-up.png     pupils to the top rim, head tilted back
sidekick-blink.png       eyes closed
sidekick-happy.png       mid-bounce, arms up, big smile — tap/entrance reaction
sidekick-contact-sheet.png   all six poses side by side, for quick reference

These are the original full-resolution masters, straight from
generation — uncropped, before the web build's trim/resize/compress
pass. Best source for print, social, or any new export.

Where it's live:
The website's working copy (cropped to a shared 700x1080 canvas,
palette-compressed for web, plus a version with the pupils erased for
the live cursor-tracking overlay) lives in the marketing site repo at
public/images/sidekick/, wired up in app/components/Sidekick.tsx.
That's a derived build artifact — treat these masters as the source
of truth, not that folder.

Regenerating or extending:
Built via Higgsfield MCP (generate_image, model gpt_image_2_5) using
sidekick-idle's generation as an image_references input so new poses
stay visually consistent — same prompt structure each time: "exact
same character, color palette, proportions, materials, lighting,
camera framing and pose as the reference image... ONLY change: ...".
Keep that pattern for any new pose so it matches this set.

Usage:
Use sidekick-idle.png as the default/cover image.
Use the directional poses for anything that implies attention or
reaction (UI empty states, email headers, loading screens).
Don't flip or recolor — regenerate instead, same prompt pattern above,
so linework/shading stays consistent with this set.
