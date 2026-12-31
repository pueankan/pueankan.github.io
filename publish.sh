#!/bin/bash
# เอา dist ขึ้นหน้าเว็บ และเก็บต้นฉบับไว้ในสาขา hongchao-src
set -e
MSG="$1"; T=$'\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_019BX1EqcHYKnQa7YNyrTQkB'
G=(git -c user.name=Claude -c user.email=noreply@anthropic.com)
cd /home/claude/pueankan.github.io && git fetch -q origin && git merge -q --ff-only origin/main
# เก็บไฟล์รุ่นก่อนไว้หนึ่งรุ่น เผื่อเครื่องที่เปิดค้างอยู่ยังเรียกใช้
rm -rf hongchao.new && cp -r /home/claude/rent-web/dist hongchao.new
prev=$(git show HEAD:hongchao/index.html 2>/dev/null | grep -oE '/(app|bill)\.[0-9a-f]{10}\.(js|css)' | tr -d / || true)
for f in $prev $(git show HEAD:hongchao/sw.js 2>/dev/null | grep -oE 'bill\.[0-9a-f]{10}\.js' || true); do [ -f "hongchao/$f" ] && cp -n "hongchao/$f" hongchao.new/ || true; done
rm -rf hongchao && mv hongchao.new hongchao && git add -A hongchao && "${G[@]}" commit -q -m "$MSG$T" && git push -q origin main
cd /tmp/srcwt && find . -mindepth 1 -maxdepth 1 ! -name .git ! -name .gitignore -exec rm -rf {} + && (cd /home/claude/rent-web && tar cf - --exclude=./node_modules --exclude=./dist --exclude=./test .) | tar xf - && git add -A && { git diff --cached --quiet || { "${G[@]}" commit -q -m "$MSG$T" && git push -q origin hongchao-src; }; }
cd /home/claude/pueankan.github.io && git log --oneline -1 && ls hongchao
