#!/usr/bin/env bash
# Builds the site from src/:
#   index.html          full document for real hosting (head, SEO meta, JSON-LD)
#   artifact/index.html body-only page for the claude.ai artifact preview
# The logo is inlined from assets/wordmark-ink.svg (exact path data). Its parts are
# coloured only through the brand tokens (marker / on-marker / ink / red-pen), which is
# exactly how wordmark-ink.svg and wordmark-paper.svg differ.
set -euo pipefail
cd "$(dirname "$0")/.."

grep -o 'd="[^"]*"' assets/wordmark-ink.svg | sed 's/^d="//;s/"$//' > build/paths.txt
S=$(sed -n 1p build/paths.txt)
AMI=$(sed -n 2p build/paths.txt)
UL=$(sed -n 3p build/paths.txt)
VB='14.78 41.93 90.81 48.07'
PARTS="<rect class=\"lg-mk\" x=\"16.78\" y=\"50.01\" width=\"23.95\" height=\"22.41\" rx=\"4\"/><path class=\"lg-s\" d=\"$S\"/><path class=\"lg-ami\" d=\"$AMI\"/><path class=\"lg-ul\" d=\"$UL\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/>"

printf '<svg class="pl-logo" viewBox="%s" role="img" aria-label="sami">%s</svg>\n' "$VB" "$PARTS" > build/logo-anim.html
printf '<svg class="brand-logo" viewBox="%s" aria-hidden="true" focusable="false">%s</svg>\n' "$VB" "$PARTS" > build/logo-inline.html

bash build/assemble.sh

awk '
  /%%LOGO_ANIM%%/   { while ((getline l < "build/logo-anim.html") > 0) print l; close("build/logo-anim.html"); next }
  /%%LOGO_INLINE%%/ { while ((getline l < "build/logo-inline.html") > 0) print l; close("build/logo-inline.html"); next }
  { print }' src/page.html > build/page.inlined.html

# full document
{ cat src/head.html; cat build/page.inlined.html; printf '\n</body>\n</html>\n'; } > index.html

# artifact page (the publisher adds its own skeleton)
mkdir -p artifact/assets
cp assets/sami-portrait.jpg artifact/assets/
{ cat src/artifact-head.html; cat build/page.inlined.html; } > artifact/index.html

echo "built: index.html ($(wc -c < index.html) bytes), artifact/index.html ($(wc -c < artifact/index.html) bytes)"
