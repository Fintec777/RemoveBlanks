#!/bin/zsh
set -euo pipefail

PROJECT_DIR="/Users/mustafaokur/Documents/M. Okur/1. PROJECTS/RemoveBlanks"
LAUNCHER="$HOME/Desktop/RemoveBlanks.command"

cat > "$LAUNCHER" <<SCRIPT
#!/bin/zsh
cd "$PROJECT_DIR"
npm start
SCRIPT

chmod +x "$LAUNCHER"
echo "Created: $LAUNCHER"
