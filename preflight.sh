#!/usr/bin/env bash
# preflight.sh — automated subset of the SDP Phase 8 launch verification checklist.
#
# Usage (run from the consuming app's repo root):
#   bash ~/Stacys Digital Playground/Social and Video/sdp-brand-assets/preflight.sh
#
# Or if sdp-brand-assets isn't cloned locally:
#   curl -sSL https://raw.githubusercontent.com/StacyHawley/sdp-brand-assets/main/preflight.sh | bash
#
# What it covers: ~35 of Phase 8's automatable items (git remote, brand sync,
# emoji audit, required routes, env var presence, Stripe webhook guards,
# Sentry/PostHog wiring, npm audit, standing-rules presence, etc.).
#
# What it does NOT cover: visual UI checks, real-device PWA install, live
# Stripe test purchases, email deliverability, dashboard-only items. Those
# stay manual — see Phase 8 in ~/Stacys Digital Playground/Business/playbooks/NEW_APP_PLAYBOOK.md.
#
# Exit code: 0 if all checks pass (warnings OK), 1 if any FAIL.

set +e  # don't fail fast — we want to run every check

# ── colors ─────────────────────────────────────────────────────────────
if [ -t 1 ]; then
  PASS_C="\033[0;32m"; FAIL_C="\033[0;31m"; WARN_C="\033[0;33m"
  INFO_C="\033[0;34m"; BOLD="\033[1m"; RESET="\033[0m"
else
  PASS_C=""; FAIL_C=""; WARN_C=""; INFO_C=""; BOLD=""; RESET=""
fi

# ── state ──────────────────────────────────────────────────────────────
PASSED=0; FAILED=0; WARNED=0
FAILURES=()
WARNINGS=()

SDP_DIR="${SDP_BRAND_ASSETS_DIR:-$HOME/Stacys Digital Playground/Social and Video/sdp-brand-assets}"

# ── helpers ────────────────────────────────────────────────────────────
pass() { echo -e "  ${PASS_C}PASS${RESET}  $1"; PASSED=$((PASSED+1)); }
fail() { echo -e "  ${FAIL_C}FAIL${RESET}  $1"; FAILED=$((FAILED+1)); FAILURES+=("$1"); }
warn() { echo -e "  ${WARN_C}WARN${RESET}  $1"; WARNED=$((WARNED+1)); WARNINGS+=("$1"); }
info() { echo -e "  ${INFO_C}INFO${RESET}  $1"; }
section() { echo ""; echo -e "${BOLD}── $1 ──${RESET}"; }

# Returns 0 if file/dir exists, 1 otherwise. Quiet.
exists() { [ -e "$1" ]; }

# ── header ─────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}SDP preflight check${RESET} — running in $(pwd)"
echo ""

# Detect what this app uses (so we only run relevant checks)
HAS_STRIPE=false
HAS_SENTRY=false
HAS_POSTHOG=false
HAS_SUPABASE=false
IS_NEXTJS_APP=false

if [ -f package.json ]; then
  grep -q '"stripe"' package.json && HAS_STRIPE=true
  grep -q '@sentry/nextjs' package.json && HAS_SENTRY=true
  grep -q 'posthog-js\|posthog-node' package.json && HAS_POSTHOG=true
  grep -q '@supabase/' package.json && HAS_SUPABASE=true
  grep -q '"next":' package.json && IS_NEXTJS_APP=true
fi

info "Detected: Next.js=$IS_NEXTJS_APP, Stripe=$HAS_STRIPE, Supabase=$HAS_SUPABASE, Sentry=$HAS_SENTRY, PostHog=$HAS_POSTHOG"

# ── 1. INFRASTRUCTURE ──────────────────────────────────────────────────
section "Infrastructure"

# git remote must point at StacyHawley
if remote=$(git remote get-url origin 2>/dev/null); then
  if [[ "$remote" =~ StacyHawley/ ]]; then
    pass "git remote: $remote"
  else
    fail "git remote does NOT point to StacyHawley/* (got: $remote)"
  fi
else
  fail "no git remote 'origin' configured"
fi

# .env.local must be gitignored
if [ -f .env.local ]; then
  if git check-ignore .env.local >/dev/null 2>&1; then
    pass ".env.local is gitignored"
  else
    fail ".env.local exists but is NOT in .gitignore (risk: secrets get committed)"
  fi
else
  warn ".env.local does not exist (OK if you only test against prod env)"
fi

# Check for accidentally-committed secrets in tracked files
if [ -d .git ]; then
  # grep tracked files for known secret patterns (live keys, JWT tokens, etc.)
  # exclude common false-positive locations
  secret_hits=$(git ls-files | xargs -I{} grep -lE 'sk_live_[A-Za-z0-9]{20,}|sk_test_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{30,}\.eyJ' {} 2>/dev/null | grep -vE '\.(md|txt|log|lock)$' | grep -vE '(node_modules|\.next|dist|build)' || true)
  if [ -z "$secret_hits" ]; then
    pass "no Stripe live/test keys, webhook secrets, or JWT tokens in tracked files"
  else
    fail "possible secrets in tracked files: $(echo "$secret_hits" | tr '\n' ' ')"
  fi
fi

# ── 2. BRAND ───────────────────────────────────────────────────────────
section "Brand baseline"

if [ -d "$SDP_DIR" ]; then
  # logo
  if [ -f public/logo.svg ] && [ -f "$SDP_DIR/logo.svg" ]; then
    if cmp -s public/logo.svg "$SDP_DIR/logo.svg"; then
      pass "public/logo.svg matches sdp-brand-assets/logo.svg"
    else
      warn "public/logo.svg DIFFERS from sdp-brand-assets/logo.svg (run 'bash $SDP_DIR/sync.sh')"
    fi
  elif [ ! -f public/logo.svg ]; then
    fail "public/logo.svg missing (run 'bash $SDP_DIR/sync.sh')"
  fi

  # brand tokens
  if [ -f app/lib/brand.ts ] && [ -f "$SDP_DIR/tokens.ts" ]; then
    if cmp -s app/lib/brand.ts "$SDP_DIR/tokens.ts"; then
      pass "app/lib/brand.ts matches sdp-brand-assets/tokens.ts"
    else
      warn "app/lib/brand.ts DIFFERS from sdp-brand-assets/tokens.ts"
    fi
  fi

  # favicon override (the Next.js triangle bug)
  if [ -f app/favicon.ico ] && [ -f "$SDP_DIR/favicons/favicon.ico" ]; then
    if cmp -s app/favicon.ico "$SDP_DIR/favicons/favicon.ico"; then
      pass "app/favicon.ico matches SDP brand (Next.js triangle override applied)"
    else
      fail "app/favicon.ico DIFFERS from SDP brand favicon (likely the Next.js triangle default — run 'cp $SDP_DIR/favicons/favicon.ico app/favicon.ico')"
    fi
  elif [ ! -f app/favicon.ico ] && [ "$IS_NEXTJS_APP" = true ]; then
    warn "app/favicon.ico missing (Next.js App Router needs it)"
  fi

  # required favicon variants in public/
  for fv in favicon.ico apple-touch-icon.png web-app-manifest-192x192.png web-app-manifest-512x512.png; do
    if [ -f "public/$fv" ]; then
      pass "public/$fv present"
    else
      warn "public/$fv missing"
    fi
  done
else
  warn "sdp-brand-assets not found at $SDP_DIR — skipping brand sync checks"
fi

# Emoji audit — fail if ANY emoji in source code (UI files)
if [ -d app ] || [ -d components ] || [ -d lib ]; then
  emoji_check=$(python3 <<'PY' 2>/dev/null
import re, os, sys
emoji_re = re.compile(r'[\U0001F000-\U0001FFFF☀-➿✀-➿⌀-⏿]')
hits = []
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in ('node_modules', '.next', '.git', 'dist', 'build', '.vercel', 'email-templates')]
    for f in files:
        if not f.endswith(('.tsx', '.ts', '.jsx', '.js')):
            continue
        if '.test.' in f or '.spec.' in f:
            continue
        path = os.path.join(root, f)
        try:
            with open(path, 'r', encoding='utf-8', errors='ignore') as fh:
                for i, line in enumerate(fh, 1):
                    if emoji_re.search(line):
                        hits.append(f"{path}:{i}")
                        if len(hits) >= 5:
                            break
        except Exception:
            pass
        if len(hits) >= 5:
            break
    if len(hits) >= 5:
        break
print('\n'.join(hits))
PY
)
  if [ -z "$emoji_check" ]; then
    pass "no emojis in UI source (tsx/ts/jsx/js, excluding tests/email-templates)"
  else
    fail "emojis found in UI source: $(echo "$emoji_check" | tr '\n' ' ')"
  fi
fi

# ── 3. PWA / MANIFEST ──────────────────────────────────────────────────
if [ "$IS_NEXTJS_APP" = true ]; then
  section "PWA / manifest"

  has_ts_manifest=false
  has_json_manifest=false
  [ -f app/manifest.ts ] && has_ts_manifest=true
  [ -f public/manifest.json ] && has_json_manifest=true

  if $has_ts_manifest && $has_json_manifest; then
    warn "BOTH app/manifest.ts AND public/manifest.json exist — ambiguous. Next.js 13+ prefers app/manifest.ts only."
  elif $has_ts_manifest; then
    pass "app/manifest.ts present (Next.js 13+ preferred form)"
  elif $has_json_manifest; then
    warn "only public/manifest.json present — consider migrating to app/manifest.ts for type safety"
  else
    fail "no manifest found (need app/manifest.ts for Add-to-Home-Screen)"
  fi
fi

# ── 4. ROUTING + REQUIRED PAGES ────────────────────────────────────────
if [ "$IS_NEXTJS_APP" = true ]; then
  section "Routing + required pages"

  # proxy.ts (renamed from middleware.ts in Next.js 16) — should be root-level
  if [ -f proxy.ts ]; then
    pass "proxy.ts exists at repo root (Next.js 16 form)"
  elif [ -f middleware.ts ]; then
    fail "middleware.ts found instead of proxy.ts (Next.js 16 renamed this — rename or you'll lose auth gating)"
  else
    warn "no proxy.ts or middleware.ts — OK if app has no auth, otherwise needed"
  fi

  # If proxy.ts exists, check that it has a PUBLIC_PATHS allowlist
  if [ -f proxy.ts ]; then
    if grep -q 'PUBLIC_PATHS' proxy.ts; then
      pass "proxy.ts uses PUBLIC_PATHS allowlist pattern"
    else
      warn "proxy.ts has no PUBLIC_PATHS allowlist — legal/install/reset pages will redirect to login"
    fi
  fi

  # required public pages
  for route in faq privacy terms install reset-password; do
    if [ -f "app/$route/page.tsx" ] || [ -f "app/$route/page.ts" ]; then
      pass "/$route route exists"
    else
      warn "/$route route missing (required by SDP baseline)"
    fi
  done

  # account page (only if app has auth via Supabase)
  if [ "$HAS_SUPABASE" = true ]; then
    if [ -f app/account/page.tsx ]; then
      pass "/account route exists"
    else
      fail "/account route missing (required when Supabase auth is used)"
    fi
  fi

  # custom 404
  if [ -f app/not-found.tsx ] || [ -f app/not-found.ts ]; then
    pass "custom 404 (app/not-found.tsx) exists"
  else
    warn "no custom app/not-found.tsx — readers see the default Next.js 404"
  fi
fi

# ── 5. ENV VARS ────────────────────────────────────────────────────────
if [ -f .env.local ]; then
  section "Env vars (.env.local)"

  check_env() {
    if grep -q "^$1=" .env.local 2>/dev/null; then
      pass "$1 set"
    else
      fail "$1 missing in .env.local"
    fi
  }

  # Like check_env but warns instead of fails (for vars that may live in Vercel only)
  warn_env() {
    if grep -q "^$1=" .env.local 2>/dev/null; then
      pass "$1 set"
    else
      warn "$1 missing in .env.local (OK if you only run prod against Vercel envs)"
    fi
  }

  if [ "$HAS_SUPABASE" = true ]; then
    check_env NEXT_PUBLIC_SUPABASE_URL
    check_env NEXT_PUBLIC_SUPABASE_ANON_KEY
    check_env SUPABASE_SERVICE_ROLE_KEY
  fi

  if [ "$HAS_STRIPE" = true ]; then
    check_env STRIPE_SECRET_KEY
    check_env STRIPE_WEBHOOK_SECRET
  fi

  if [ "$HAS_SENTRY" = true ]; then
    warn_env NEXT_PUBLIC_SENTRY_DSN
  fi

  if [ "$HAS_POSTHOG" = true ]; then
    check_env NEXT_PUBLIC_POSTHOG_KEY
    check_env NEXT_PUBLIC_POSTHOG_HOST
  fi

  # App version (used in footer)
  if grep -q "^NEXT_PUBLIC_APP_VERSION=" .env.local 2>/dev/null; then
    pass "NEXT_PUBLIC_APP_VERSION set"
  else
    warn "NEXT_PUBLIC_APP_VERSION missing (footer version chip won't render)"
  fi
fi

# ── 6. STRIPE WEBHOOK GUARDS ───────────────────────────────────────────
if [ "$HAS_STRIPE" = true ]; then
  section "Stripe webhook guards"

  webhook_file=""
  for candidate in app/api/webhook/route.ts app/api/stripe/webhook/route.ts app/api/webhooks/stripe/route.ts; do
    if [ -f "$candidate" ]; then
      webhook_file="$candidate"
      break
    fi
  done

  if [ -z "$webhook_file" ]; then
    fail "Stripe in package.json but no webhook route found at app/api/webhook/route.ts"
  else
    info "webhook: $webhook_file"

    # Foreign-event filter: any 200 + ignored:true response IS the SDP pattern,
    # regardless of whether the gate uses a static KNOWN_PRICE_IDS list or a
    # DB-table tier lookup. Accept either shape.
    if grep -qE 'ignored\s*:\s*true' "$webhook_file"; then
      pass "foreign-event filter present (returns 200 + ignored:true for non-app sessions)"
    elif grep -q 'KNOWN_PRICE_IDS\|known_price_ids' "$webhook_file"; then
      pass "foreign-event filter present (KNOWN_PRICE_IDS guard)"
    else
      fail "foreign-event filter MISSING — sales from other SDP products will 4xx/5xx the endpoint. See playbook §6b."
    fi

    # Idempotent ledger: must reference 23505 (unique-violation) AND a stripe ID
    # column (any of payment_id, session_id, invoice_id).
    if grep -q '23505' "$webhook_file" && grep -qE 'stripe_(payment|session|invoice)_id' "$webhook_file"; then
      pass "idempotent ledger pattern present (stripe id + 23505 handling)"
    else
      fail "idempotent ledger MISSING — Stripe retries will double-credit users. See playbook §6b."
    fi

    # Should NOT use supabase.functions.invoke for mailerlite sync.
    # Match only actual await/return calls — skip comments that mention the pattern.
    if grep -E '(await|return)\s+\w+\.functions\.invoke' "$webhook_file" | grep -vE '^\s*(//|\*)' | grep -q .; then
      warn "webhook calls supabase.functions.invoke() — known fragile pattern. Use direct fetch with x-internal-secret instead. See ARCHITECTURE.md 'bit us once' #13."
    else
      pass "webhook does not use supabase.functions.invoke() (correctly uses direct fetch + x-internal-secret pattern)"
    fi
  fi
fi

# ── 7. OBSERVABILITY (Sentry + PostHog) ────────────────────────────────
if [ "$HAS_SENTRY" = true ]; then
  section "Sentry"

  for f in instrumentation.ts sentry.client.config.ts sentry.server.config.ts sentry.edge.config.ts; do
    if [ -f "$f" ]; then
      pass "$f present"
    else
      warn "$f missing"
    fi
  done

  if [ -f app/error.tsx ]; then
    if grep -q 'Sentry.captureException\|captureException' app/error.tsx; then
      pass "app/error.tsx calls Sentry.captureException"
    else
      warn "app/error.tsx exists but doesn't call Sentry.captureException — client errors won't reach Sentry"
    fi
  else
    warn "app/error.tsx missing — no error boundary"
  fi

  if [ -f next.config.ts ] && grep -q 'withSentryConfig' next.config.ts; then
    pass "next.config.ts wrapped with withSentryConfig"
  else
    warn "next.config.ts not wrapped with withSentryConfig — source maps + tunneling not configured"
  fi
fi

if [ "$HAS_POSTHOG" = true ]; then
  section "PostHog"

  if [ -f lib/posthog.tsx ] || [ -f lib/posthog.ts ]; then
    pass "lib/posthog.* present"
  else
    warn "lib/posthog.* missing — PostHog client not wired"
  fi

  if [ -f app/layout.tsx ] && grep -q 'PostHogProvider' app/layout.tsx; then
    pass "app/layout.tsx wraps children in PostHogProvider"
  else
    warn "app/layout.tsx does NOT contain PostHogProvider — no pageviews captured"
  fi
fi

# ── 8. STANDING RULES ──────────────────────────────────────────────────
section "Standing rules"

if [ -f CLAUDE.md ] && [ -f AGENTS.md ]; then
  if grep -q 'sdp-standing-rules' AGENTS.md; then
    pass "AGENTS.md contains sdp-standing-rules block"
  else
    warn "AGENTS.md exists but is missing the sdp-standing-rules block — re-deploy from sdp-brand-assets template"
  fi
else
  warn "CLAUDE.md or AGENTS.md missing — agents won't see the SDP standing rules"
fi

# ── 9. NPM AUDIT ───────────────────────────────────────────────────────
if [ -f package-lock.json ]; then
  section "npm audit"

  audit_output=$(npm audit --json --omit=dev 2>/dev/null)
  if [ -z "$audit_output" ]; then
    warn "npm audit returned nothing — network issue or registry blocked"
  else
    high=$(echo "$audit_output" | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('metadata',{}).get('vulnerabilities',{}).get('high', 0))" 2>/dev/null)
    critical=$(echo "$audit_output" | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('metadata',{}).get('vulnerabilities',{}).get('critical', 0))" 2>/dev/null)
    if [ "${high:-0}" -eq 0 ] && [ "${critical:-0}" -eq 0 ]; then
      pass "npm audit clean (0 high, 0 critical)"
    else
      fail "npm audit: ${critical:-?} critical, ${high:-?} high vulnerabilities — run 'npm audit' for details"
    fi
  fi
fi

# ── SUMMARY ────────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════════════════════════════"
TOTAL=$((PASSED+FAILED+WARNED))
echo -e "  ${BOLD}Total: $TOTAL checks${RESET}  —  ${PASS_C}$PASSED PASS${RESET}  ${FAIL_C}$FAILED FAIL${RESET}  ${WARN_C}$WARNED WARN${RESET}"
echo "════════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
  echo ""
  echo -e "${FAIL_C}${BOLD}Failures (block launch):${RESET}"
  for f in "${FAILURES[@]}"; do echo "  • $f"; done
fi

if [ $WARNED -gt 0 ]; then
  echo ""
  echo -e "${WARN_C}${BOLD}Warnings (review, may not block):${RESET}"
  for w in "${WARNINGS[@]}"; do echo "  • $w"; done
fi

echo ""
echo "Reminder: this script covers ~35 of Phase 8's ~60 items. Visual/UI/external"
echo "dashboard items (real-device PWA install, live Stripe purchase, email"
echo "deliverability, etc.) still need manual checks. See ~/Stacys Digital Playground/Business/playbooks/NEW_APP_PLAYBOOK.md §8."

if [ $FAILED -gt 0 ]; then
  exit 1
fi
exit 0
