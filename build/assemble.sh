#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
{
  cat src/early.html
  printf '<style>\n'; cat src/style.css; printf '</style>\n'
  cat src/body.html
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>\n'
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>\n'
  printf '<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>\n'
  printf '<script>\n'; cat src/app.js; printf '</script>\n'
} > src/page.html
