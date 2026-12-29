#!/usr/bin/env python3
"""
Generate compact British English (.mp3) voice clips for Starlight Meadows Spelling.
Uses free Microsoft Edge neural TTS via `edge-tts` (no paid API keys required).

Usage:
  uv run --python 3.12 --with edge-tts python scripts/generate_spelling_audio.py
  uv run --python 3.12 --with edge-tts python scripts/generate_spelling_audio.py --force
"""
import argparse
import asyncio
import re
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
SPELLING_JS = ROOT / "js" / "spellingEngine.js"
OUT_DIR = ROOT / "assets" / "audio" / "spelling"

DEFAULT_VOICE = "en-GB-LibbyNeural"
WORD_RATE = "-8%"
CONFIRM_RATE = "+0%"

CONFIRM_CLIPS = {
    "confirm_brilliant": "Brilliant!",
    "confirm_well_done": "Well done!",
    "confirm_fantastic": "Fantastic!",
    "confirm_great_job": "Great job!",
    "confirm_splendid": "Splendid!",
}


def extract_words(js_path: Path) -> list[str]:
    text = js_path.read_text(encoding="utf-8")
    bank_start = text.find("const WORD_BANK = {")
    if bank_start < 0:
        raise RuntimeError("Could not locate WORD_BANK in js/spellingEngine.js")
    bank_end = text.find("let recentSubjects", bank_start)
    section = text[bank_start:bank_end if bank_end > bank_start else len(text)]
    words = re.findall(r"word:\s*'([A-Z]+)'", section)
    seen = set()
    unique = []
    for w in words:
        if w not in seen:
            seen.add(w)
            unique.append(w)
    if len(unique) != 140:
        raise RuntimeError(f"Expected 140 unique spelling words, found {len(unique)}")
    return unique


async def synthesize_one(
    sem: asyncio.Semaphore,
    text: str,
    out_file: Path,
    voice: str,
    rate: str,
    force: bool,
) -> tuple[str, int, bool]:
    if not force and out_file.exists() and out_file.stat().st_size > 800:
        return (out_file.name, out_file.stat().st_size, False)

    async with sem:
        last_err = None
        for attempt in range(1, 4):
            try:
                tmp_file = out_file.with_suffix(".mp3.tmp")
                comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                await comm.save(str(tmp_file))
                size = tmp_file.stat().st_size if tmp_file.exists() else 0
                if size < 500:
                    raise RuntimeError(f"Generated audio too small ({size} bytes)")
                tmp_file.replace(out_file)
                return (out_file.name, size, True)
            except Exception as exc:
                last_err = exc
                await asyncio.sleep(0.6 * attempt)
        raise RuntimeError(f"Failed to synthesize {out_file.name}: {last_err}")


async def main_async(voice: str, force: bool, concurrency: int) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    words = extract_words(SPELLING_JS)
    sem = asyncio.Semaphore(max(1, concurrency))

    tasks = []
    for word in words:
        slug = word.lower()
        spoken = word.capitalize()
        tasks.append(
            synthesize_one(sem, spoken, OUT_DIR / f"{slug}.mp3", voice, WORD_RATE, force)
        )
    for clip_id, phrase in CONFIRM_CLIPS.items():
        tasks.append(
            synthesize_one(sem, phrase, OUT_DIR / f"{clip_id}.mp3", voice, CONFIRM_RATE, force)
        )

    results = await asyncio.gather(*tasks)
    generated = sum(1 for _, _, fresh in results if fresh)
    total_bytes = sum(sz for _, sz, _ in results)
    min_bytes = min(sz for _, sz, _ in results)
    max_bytes = max(sz for _, sz, _ in results)
    print(
        f"Voice={voice} | Clips={len(results)} (generated={generated}, reused={len(results) - generated}) "
        f"| Total={total_bytes / 1024:.1f} KB (min={min_bytes} B, max={max_bytes} B)"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate British English spelling audio clips")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Edge TTS en-GB voice name")
    parser.add_argument("--force", action="store_true", help="Regenerate all clips even if present")
    parser.add_argument("--concurrency", type=int, default=6, help="Max concurrent TTS requests")
    args = parser.parse_args()
    asyncio.run(main_async(args.voice, args.force, args.concurrency))


if __name__ == "__main__":
    try:
        main()
    except Exception as err:
        print(f"ERROR: {err}", file=sys.stderr)
        sys.exit(1)
