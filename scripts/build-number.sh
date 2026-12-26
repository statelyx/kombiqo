#!/bin/bash
# Minutes since 1 January 2026. GitHub and Codemagic both use it, so the number always grows, whichever of them builds.
echo $(( ($(date -u +%s) - 1767225600) / 60 ))
