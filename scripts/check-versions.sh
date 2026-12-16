#!/bin/sh
# Checks the version of each folder (docs/RELEASING.md §1):
#   - VERSION has the form 1.0.0 or 1.0.0-dev
#   - the apps' build files say the same number, without -dev; on iOS all eight MARKETING_VERSION,
#     and all eight CURRENT_PROJECT_VERSION equal among themselves (tickwave's CMakeLists.txt reads
#     VERSION, so it has no copy)
#   - a published version (no -dev) has its heading with a date in CHANGELOG.md
#   - a -dev heading in CHANGELOG.md has the number VERSION says
#   - a published version has its tag (only a warning: the tag is made after this check runs)
# Ends with status 1 if anything is wrong.
#
#   scripts/check-versions.sh

cd "$(dirname "$0")/.." || exit 1

if [ -t 1 ]; then red=$(printf '\033[31m'); yellow=$(printf '\033[33m'); green=$(printf '\033[32m'); off=$(printf '\033[0m')
else red=; yellow=; green=; off=; fi

errors=0
problems=
fail() { problems="$problems         ${red}✗ $1${off}
"; errors=$((errors + 1)); }
warn() { problems="$problems         ${yellow}⚠ $1${off}
"; }

# The heading checks of CHANGELOG.md, for platform $1 at version $2 (as VERSION says it).
check_changelog() {
    name=$1 version=$2
    if [ ! -f CHANGELOG.md ]; then fail "CHANGELOG.md is missing"; return; fi
    case $version in
        *-dev) ;;
        *)
            if ! grep -Eq "^## $name $version — [0-9]{4}-[0-9]{2}-[0-9]{2}\$" CHANGELOG.md; then
                if grep -q "^## $name $version\( \|\$\)" CHANGELOG.md; then
                    fail "CHANGELOG.md: \"## $name $version\" needs a date, as \"## $name $version — 2026-12-20\""
                else
                    fail "CHANGELOG.md: \"## $name $version — <date>\" is missing"
                fi
            fi ;;
    esac
    grep "^## $name [^ ]*-dev" CHANGELOG.md | while IFS= read -r line; do
        [ "$line" = "## $name $version" ] || echo "$line"
    done > "$tmp"
    while IFS= read -r line; do
        fail "CHANGELOG.md: \"$line\", but VERSION says $version"
    done < "$tmp"
}

# The tag of a published version: $1 the tag, $2 the repository.
check_tag() {
    git -C "$2" rev-parse -q --verify "refs/tags/$1" > /dev/null || warn "no tag $1 yet"
}

tmp=$(mktemp) || exit 1
trap 'rm -f "$tmp"' EXIT

# One folder: $1 label, $2 folder, $3 name in CHANGELOG.md (empty: none), $4 tag prefix, $5 repository.
# The build files' numbers are read by the caller into $built, one "<where> <number>" per line.
report() {
    label=$1 folder=$2 name=$3 prefix=$4 repo=$5
    problems=
    version=$(tr -d '[:space:]' < "$folder/VERSION" 2>/dev/null)
    if [ -z "$version" ]; then
        fail "$folder/VERSION is missing or empty"
    elif ! echo "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-dev)?$'; then
        fail "$folder/VERSION says \"$version\", not 1.0.0 or 1.0.0-dev"
    else
        plain=${version%-dev}
        if [ -z "$built" ]; then fail "no version found in the build files"; built=nocopy; fi
        : > "$tmp"
        [ "$built" = nocopy ] || echo "$built" | while IFS= read -r entry; do
            [ -n "$entry" ] || continue
            [ "${entry##* }" = "$plain" ] || echo "${entry% *} says ${entry##* }, VERSION says $plain"
        done > "$tmp"
        while IFS= read -r line; do fail "$line"; done < "$tmp"
        [ -n "$name" ] && check_changelog "$name" "$version"
        [ "$plain" = "$version" ] && check_tag "$prefix$version" "$repo"
    fi
    if [ -z "$problems" ]; then mark="${green}✓${off}"; else mark=; fi
    printf '%-9s%-12s%s\n' "$label" "${version:-?}" "$mark"
    printf '%s' "$problems"
}

# Android
built=$(sed -n 's/^ *versionName = "\(.*\)"$/app\/build.gradle.kts \1/p' apps/android/app/build.gradle.kts)
report android apps/android Android android-v .

# iOS: each build configuration of each target, named "<target> (<configuration>)"
pbx=apps/ios/metronomy.xcodeproj/project.pbxproj
ios_settings() {
    awk -v key="$1" '
        # The configuration lists name each target and the ids of its configurations.
        /\/\* Build configuration list for PBXNativeTarget "/ { split($0, q, "\""); target = q[2]; inlist = 1 }
        inlist && /\/\* (Debug|Release) \*\/,/ { owner[$1] = target }
        inlist && /^\t\t};/ { inlist = 0 }
        # A configuration: its id, then its settings, then its name.
        /isa = XCBuildConfiguration;/ { id = prev }
        { prev = $1 }
        $1 == key { value[id] = $3; sub(/;$/, "", value[id]); sub(/^"/, "", value[id]); sub(/"$/, "", value[id]) }
        /^\t\t\tname = / && id != "" { name[id] = $3; sub(/;$/, "", name[id]) }
        END { for (i in value) if (i in owner) print "Xcode: " owner[i] " (" name[i] ") " value[i] }
    ' "$pbx" | sort
}
built=$(ios_settings MARKETING_VERSION)
report ios apps/ios iOS ios-v .
builds=$(ios_settings CURRENT_PROJECT_VERSION)
first=$(echo "$builds" | head -1 | awk '{print $NF}')
odd=$(echo "$builds" | awk -v f="$first" '$NF != f')
if [ -n "$odd" ]; then
    echo "$odd" | while IFS= read -r line; do
        printf '         %s✗ build number: %s, the others say %s%s\n' "$red" "${line#Xcode: }" "$first" "$off"
    done
    errors=$((errors + 1))
fi

# Web
built=$(sed -n 's/^  "version": "\(.*\)",$/package.json \1/p' apps/web/package.json)
report web apps/web Web web-v .

# tickwave, its own repository: CMakeLists.txt reads VERSION, so there is no copy to compare;
# no heading in CHANGELOG.md
built=nocopy
report tickwave tickwave "" v tickwave

[ "$errors" -eq 0 ] || exit 1
