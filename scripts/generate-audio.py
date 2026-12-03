"""
Offline studio audio generator for 《百鬼汤屋》 (Yokai Bathhouse)
Powered by sound-skills (sfizz + VSCO 2 CE + VCSL + pedalboard + FFmpeg).
Generates 1 seamless Japanese pentatonic BGM loop and 14 bespoke game SFX.
"""
import os
import subprocess
import sys
from pathlib import Path
import numpy as np
from pedalboard import Pedalboard, Reverb, HighpassFilter, LowpassFilter, Compressor

sys.path.insert(0, r"C:\Users\Administrator\.gemini\config\plugins\sound-skills\skills\procedural-audio\scripts")
import audio_kit as ak

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_WEB_DIR = REPO_ROOT / "public" / "audio"
MASTER_DIR = Path(r"C:\Users\Administrator\.gemini\antigravity\brain\0b5d75f1-53e3-44db-ab80-c5a0b786dd2f\scratch\audio_masters")
FFMPEG = r"C:\Users\Administrator\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe"

OUT_WEB_DIR.mkdir(parents=True, exist_ok=True)
MASTER_DIR.mkdir(parents=True, exist_ok=True)

SR = ak.SR  # 48000 Hz


def export_master_and_mp3(name: str, audio: np.ndarray, bitrate: str = "128k", target_lufs: float | None = None):
    """Write 48kHz/24-bit master WAV and encode compact MP3 for lightweight web/mobile delivery."""
    wav_path = MASTER_DIR / f"{name}.wav"
    mp3_path = OUT_WEB_DIR / f"{name}.mp3"
    ak.write(wav_path, audio)

    af_chain = []
    if target_lufs is not None:
        af_chain.append(f"loudnorm=I={target_lufs}:TP=-1.2:LRA=9")
    cmd = [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav_path)]
    if af_chain:
        cmd += ["-af", ",".join(af_chain)]
    cmd += ["-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", bitrate, str(mp3_path)]
    subprocess.run(cmd, check=True)
    size_kb = mp3_path.stat().st_size / 1024
    print(f"  [EXPORT] {name}.mp3 ({size_kb:.1f} KB)")
    return wav_path, mp3_path


def make_bgm(harp, flute, marimba, frame_drum, woodblock, mark_trees, ocean_drum):
    """Compose a 16-bar (38.4s @ 100 BPM) cozy Japanese D-Yo pentatonic bathhouse loop."""
    print("Rendering Japanese bathhouse BGM (100 BPM, 16 bars, D Yo pentatonic)...")
    BPM = 100.0
    B = 60.0 / BPM  # 0.6s per beat
    BAR = 4 * B     # 2.4s per bar
    LOOP_DUR = 16 * BAR  # 38.4s exact loop length
    TAIL = 3.0

    # D Yo scale: D4=62, E4=64, G4=67, A4=69, B4=71, D5=74, E5=76, G5=79, A5=81
    # 4-bar harmonic progression repeated x4 with evolving flute melody
    chords = [
        # Bar 0..3: Dsus4 -> Gadd9 -> Em7 -> Asus4
        [50, 57, 62, 69],  # D
        [55, 62, 67, 71],  # G
        [52, 59, 64, 67],  # Em
        [57, 64, 69, 74],  # A
    ]

    harp_notes = []
    marimba_notes = []
    drum_notes = []
    wood_notes = []

    for bar in range(16):
        ch = chords[bar % 4]
        t0 = bar * BAR
        # Koto-like flowing pentatonic 8th-note harp arpeggio
        arp_pattern = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 12]
        for step, note in enumerate(arp_pattern):
            vel = 88 if step in (0, 4) else 70 + (step % 3) * 5
            harp_notes.append((note, t0 + step * 0.5 * B, 0.85 * B, vel))
        # Soft warm marimba bass pulse on beats 1 and 3
        marimba_notes.append((ch[0], t0, 1.2 * B, 84))
        marimba_notes.append((ch[1], t0 + 2.0 * B, 1.0 * B, 74))
        marimba_notes.append((ch[0] + 12, t0 + 3.5 * B, 0.5 * B, 64))
        # Cozy gentle frame drum pulse (like distant soft taiko)
        drum_notes.append((60, t0, 0.4, 72))
        drum_notes.append((63, t0 + 2.0 * B, 0.3, 58))
        if bar % 2 == 1:
            drum_notes.append((64, t0 + 3.0 * B, 0.25, 52))
            wood_notes.append((60, t0 + 3.5 * B, 0.15, 48))

    # Expressive shinobue-style flute melody across 16 bars (D5=74..A5=81)
    melody = [
        # Phrase A (bars 0..3)
        (74, 0.0, 1.5, 86), (76, 1.5, 0.5, 78), (79, 2.0, 2.0, 90),
        (81, 4.0, 1.5, 92), (79, 5.5, 0.5, 82), (76, 6.0, 2.0, 84),
        (74, 8.0, 1.0, 82), (71, 9.0, 1.0, 78), (74, 10.0, 2.0, 86),
        (76, 12.0, 3.0, 84),
        # Phrase B (bars 4..7)
        (79, 16.0, 1.5, 90), (81, 17.5, 0.5, 84), (86, 18.0, 2.0, 94),
        (81, 20.0, 1.0, 88), (79, 21.0, 1.0, 82), (76, 22.0, 2.0, 84),
        (74, 24.0, 1.5, 84), (76, 25.5, 0.5, 78), (79, 26.0, 1.5, 86), (76, 27.5, 0.5, 76),
        (74, 28.0, 3.2, 86),
        # Phrase C (bars 8..11 - gentle breathy interlude)
        (69, 34.0, 2.0, 74), (71, 36.0, 1.5, 78), (74, 37.5, 2.5, 82),
        (76, 40.0, 2.0, 80), (74, 42.0, 2.0, 78), (71, 44.0, 3.0, 76),
        # Phrase D (bars 12..15 - warm nostalgic resolution back to D)
        (74, 48.0, 1.5, 88), (76, 49.5, 0.5, 82), (81, 50.0, 2.0, 92),
        (79, 52.0, 1.5, 88), (76, 53.5, 0.5, 80), (74, 54.0, 2.0, 84),
        (71, 56.0, 1.0, 80), (74, 57.0, 1.0, 84), (76, 58.0, 2.0, 86),
        (74, 60.0, 3.4, 84),
    ]
    flute_notes = [(n, beat * B, dur * B, vel) for (n, beat, dur, vel) in melody]

    # Render stems
    s_harp = ak.render(harp, harp_notes, tail=TAIL)
    s_marimba = ak.render(marimba, marimba_notes, tail=TAIL)
    s_flute = ak.render(flute, flute_notes, tail=TAIL)
    s_drum = ak.render(frame_drum, drum_notes, tail=1.5)
    s_wood = ak.render(woodblock, wood_notes, tail=1.0)
    s_chime1 = ak.render(mark_trees, [(64, 0.0, 2.2, 76)], tail=2.0)
    s_water = ak.render(ocean_drum, [(60, 0.0, 5.5, 70)], tail=1.5)

    # Warm lush hall reverb bus for melodic instruments
    music_bus = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=85.0),
        LowpassFilter(cutoff_frequency_hz=9200.0),
        Reverb(room_size=0.62, damping=0.58, wet_level=0.34, dry_level=0.78, width=0.9),
        Compressor(threshold_db=-16.0, ratio=2.0, attack_ms=20.0, release_ms=180.0),
    ])
    perc_bus = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=55.0),
        Reverb(room_size=0.38, damping=0.65, wet_level=0.16, dry_level=0.9),
    ])

    raw = ak.timeline(LOOP_DUR + TAIL)
    melodic = ak.timeline(LOOP_DUR + TAIL)
    ak.place(melodic, s_harp, 0.0, -7.5)
    ak.place(melodic, s_marimba, 0.0, -9.5)
    ak.place(melodic, s_flute, 0.0, -6.5)
    ak.place(melodic, s_chime1, 7.5 * BAR, -16.0)
    ak.place(melodic, s_chime1, 15.4 * BAR, -16.0)
    melodic = music_bus(melodic, SR)

    perc = ak.timeline(LOOP_DUR + TAIL)
    ak.place(perc, s_drum, 0.0, -13.0)
    ak.place(perc, s_wood, 0.0, -16.5)
    perc = perc_bus(perc, SR)

    ak.place(raw, melodic, 0.0, 0.0)
    ak.place(raw, perc, 0.0, 0.0)
    # Subtle warm rushing hot-spring water bed underneath
    for t in np.arange(0.0, LOOP_DUR, 4.8):
        ak.place(raw, ak.fade(s_water, 0.8, 0.8), t, -23.5)

    # Wrap tail seamlessly back into the beginning for zero-click loop!
    n_loop = int(round(LOOP_DUR * SR))
    looped = raw[:, :n_loop].copy()
    tail_len = min(raw.shape[1] - n_loop, n_loop)
    if tail_len > 0:
        looped[:, :tail_len] += raw[:, n_loop:n_loop + tail_len]

    # Tiny 12ms edge soften to guarantee zero click
    looped = ak.fade(looped, fade_in=0.012, fade_out=0.012)
    mastered = ak.master(looped, peak_db=-1.2, limiter_drive_db=1.5)
    return export_master_and_mp3("bgm_bathhouse", mastered, bitrate="128k", target_lufs=-16.5)


def make_all_sfx(harp, marimba, woodblock, gong, mark_trees, hand_bells, hand_chimes, frame_drum, ocean_drum):
    print("Rendering 14 bespoke bathhouse SFX...")
    soft_rev = Pedalboard([Reverb(room_size=0.42, damping=0.6, wet_level=0.22, dry_level=0.88)])
    hall_rev = Pedalboard([Reverb(room_size=0.68, damping=0.52, wet_level=0.35, dry_level=0.82)])

    # 1-2. Wooden geta footsteps (two subtle pitch/timbre variations)
    for idx, (key, vel, lpf) in enumerate([(60, 76, 2600.0), (61, 72, 2200.0)], start=1):
        mix = ak.timeline(0.28)
        w = ak.render(woodblock, [(key, 0.0, 0.14, vel)], tail=0.2)
        thump = ak.render(frame_drum, [(62, 0.0, 0.12, 62)], tail=0.2)
        ak.place(mix, w, 0.0, -5.0)
        ak.place(mix, thump, 0.0, -9.0)
        mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=lpf), HighpassFilter(cutoff_frequency_hz=90.0)])(mix, SR)
        export_master_and_mp3(f"sfx_step_{idx}", ak.master(ak.fade(mix, 0.002, 0.06)), bitrate="96k")

    # 3. Pickup wooden bath plaque / snack
    mix = ak.timeline(0.38)
    ak.place(mix, ak.render(woodblock, [(61, 0.0, 0.12, 85)], tail=0.2), 0.0, -5.0)
    ak.place(mix, ak.render(marimba, [(74, 0.03, 0.2, 88), (81, 0.09, 0.25, 82)], tail=0.3), 0.0, -6.0)
    export_master_and_mp3("sfx_pickup", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.08)), bitrate="96k")

    # 4. Warm bathwater splash when tossing herb token into tub
    mix = ak.timeline(1.1)
    splash_n = ak.noise_sweep(0.42, f0=1800, f1=420, width_oct=1.3, curve=0.6, seed=11)
    bubble_up = ak.noise_sweep(0.36, f0=360, f1=2200, width_oct=0.9, curve=1.4, seed=22)
    water_o = ak.render(ocean_drum, [(60, 0.0, 0.7, 95)], tail=0.4)
    chime = ak.render(hand_chimes, [(74, 0.08, 0.5, 76), (81, 0.18, 0.6, 82)], tail=0.5)
    ak.place(mix, ak.fade(splash_n, 0.01, 0.18), 0.0, -4.0)
    ak.place(mix, ak.fade(bubble_up, 0.02, 0.14), 0.06, -7.5)
    ak.place(mix, water_o, 0.02, -9.0)
    ak.place(mix, chime, 0.0, -10.5)
    export_master_and_mp3("sfx_splash", ak.master(ak.fade(soft_rev(mix, SR), 0.005, 0.2)), bitrate="96k")

    # 5. Crisp soapy brush scrub swish
    mix = ak.timeline(0.36)
    sw1 = ak.noise_sweep(0.14, f0=1200, f1=4200, width_oct=0.85, curve=0.9, seed=31)
    sw2 = ak.noise_sweep(0.15, f0=3800, f1=1400, width_oct=0.85, curve=0.7, seed=32)
    ak.place(mix, ak.fade(sw1, 0.01, 0.04), 0.0, -4.5)
    ak.place(mix, ak.fade(sw2, 0.01, 0.05), 0.15, -5.5)
    export_master_and_mp3("sfx_scrub", ak.master(ak.fade(mix, 0.004, 0.05)), bitrate="96k")

    # 6. Sparkling clean tub triumph chime
    mix = ak.timeline(1.35)
    mt = ak.render(mark_trees, [(62, 0.0, 0.9, 92)], tail=0.5)
    hc = ak.render(hand_chimes, [(74, 0.0, 0.5, 88), (79, 0.09, 0.55, 90), (86, 0.18, 0.7, 96)], tail=0.6)
    ak.place(mix, mt, 0.0, -8.0)
    ak.place(mix, hc, 0.0, -4.0)
    export_master_and_mp3("sfx_clean", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.25)), bitrate="96k")

    # 7. Cozy brick furnace coal toss + fire roar
    mix = ak.timeline(0.95)
    roar = ak.noise_sweep(0.55, f0=220, f1=1100, width_oct=1.2, curve=0.7, seed=41)
    crackle = ak.noise_sweep(0.28, f0=2600, f1=5200, width_oct=0.7, curve=1.2, seed=42)
    boom = ak.sub_drop(seconds=0.42, f0=115.0, f1=52.0, glide=0.25, decay=0.18, drive=1.3)
    ak.place(mix, ak.fade(roar, 0.02, 0.25), 0.02, -4.5)
    ak.place(mix, ak.fade(crackle, 0.01, 0.12), 0.12, -10.5)
    ak.place(mix, boom, 0.0, -6.5)
    export_master_and_mp3("sfx_coal", ak.master(ak.fade(mix, 0.004, 0.16)), bitrate="96k")

    # 8. Crisp coin clink
    mix = ak.timeline(0.75)
    hb = ak.render(hand_bells, [(60, 0.0, 0.45, 92), (62, 0.08, 0.5, 96)], tail=0.4)
    hc = ak.render(hand_chimes, [(86, 0.0, 0.35, 88), (93, 0.08, 0.45, 94)], tail=0.4)
    ak.place(mix, hb, 0.0, -6.0)
    ak.place(mix, hc, 0.0, -5.0)
    export_master_and_mp3("sfx_coin", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.15)), bitrate="96k")

    # 9. Big coin jackpot burst
    mix = ak.timeline(1.6)
    gliss = [(n, i * 0.055, 0.55, 92) for i, n in enumerate([62, 64, 67, 69, 74, 76, 79, 81, 86])]
    ak.place(mix, ak.render(harp, gliss, tail=0.7), 0.0, -5.5)
    ak.place(mix, ak.render(hand_bells, [(60, 0.04, 0.5, 95), (61, 0.16, 0.5, 95), (62, 0.28, 0.6, 102)], tail=0.5), 0.0, -5.0)
    ak.place(mix, ak.render(mark_trees, [(62, 0.1, 0.9, 86)], tail=0.6), 0.0, -9.5)
    export_master_and_mp3("sfx_coin_big", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.28)), bitrate="96k")

    # 10. Catching Tanuki fake leaf money (playful hyoshigi clapper + upbeat reward!)
    mix = ak.timeline(1.0)
    ak.place(mix, ak.render(woodblock, [(62, 0.0, 0.12, 110), (62, 0.11, 0.12, 118)], tail=0.2), 0.0, -3.5)
    ak.place(mix, ak.render(marimba, [(67, 0.16, 0.2, 94), (74, 0.24, 0.25, 98), (79, 0.32, 0.35, 105)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.render(hand_bells, [(62, 0.32, 0.5, 95)], tail=0.4), 0.0, -6.5)
    export_master_and_mp3("sfx_catch_fake", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.18)), bitrate="96k")

    # 11. Majestic Japanese Temple Gong (VIP Inari Fox & Mud River God arrival!)
    mix = ak.timeline(3.2)
    g1 = ak.render(gong, [(60, 0.0, 2.4, 114)], tail=1.4)
    sub = ak.sub_drop(seconds=1.1, f0=78.0, f1=44.0, glide=0.65, decay=0.42, drive=1.35)
    ak.place(mix, g1, 0.0, -2.5)
    ak.place(mix, sub, 0.0, -9.0)
    export_master_and_mp3("sfx_gong", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.55)), bitrate="128k")

    # 12. Opening bell & welcoming koto flourish
    mix = ak.timeline(2.1)
    ak.place(mix, ak.render(hand_bells, [(60, 0.0, 0.8, 100), (62, 0.22, 0.9, 105)], tail=0.6), 0.0, -4.5)
    ak.place(mix, ak.render(harp, [(62, 0.08, 0.8, 92), (69, 0.18, 0.8, 92), (74, 0.28, 0.9, 96), (76, 0.38, 0.9, 96), (81, 0.48, 1.1, 100)], tail=0.8), 0.0, -5.0)
    ak.place(mix, ak.render(mark_trees, [(60, 0.2, 1.2, 85)], tail=0.7), 0.0, -10.0)
    export_master_and_mp3("sfx_bell_start", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.35)), bitrate="96k")

    # 13. Tea / Special Elixir PERFECT BREW golden chime
    mix = ak.timeline(1.3)
    ak.place(mix, ak.render(hand_chimes, [(74, 0.0, 0.45, 92), (81, 0.07, 0.5, 96), (86, 0.14, 0.65, 104), (93, 0.21, 0.75, 108)], tail=0.5), 0.0, -3.5)
    ak.place(mix, ak.render(harp, [(74, 0.0, 0.6, 95), (81, 0.07, 0.6, 95), (86, 0.14, 0.8, 102)], tail=0.5), 0.0, -6.0)
    export_master_and_mp3("sfx_tea_perfect", ak.master(ak.fade(hall_rev(mix, SR), 0.003, 0.22)), bitrate="96k")

    # 14. Tea / Elixir slightly missed / gentle thud
    mix = ak.timeline(0.55)
    ak.place(mix, ak.render(frame_drum, [(62, 0.0, 0.2, 95)], tail=0.25), 0.0, -4.0)
    ak.place(mix, ak.render(marimba, [(57, 0.0, 0.25, 86), (52, 0.12, 0.3, 80)], tail=0.25), 0.0, -5.5)
    export_master_and_mp3("sfx_tea_miss", ak.master(ak.fade(mix, 0.003, 0.12)), bitrate="96k")

    # 15. Epic Mud River God Purification Fanfare (reverse swell -> hit -> shimmering coins!)
    HIT = 0.85
    mix = ak.timeline(HIT + 2.6)
    raw_gong = ak.render(gong, [(60, 0.0, 1.4, 108)], tail=1.2)
    rev_swell = ak.reverse(raw_gong)[:, -int(0.82 * SR):]
    ak.place(mix, ak.fade(rev_swell, fade_in=0.25), HIT - rev_swell.shape[1] / SR, -7.5)
    ak.place(mix, ak.noise_sweep(HIT, f0=350, f1=6500, curve=2.0, seed=77), 0.0, -11.0)
    ak.place(mix, ak.sub_drop(seconds=0.9, f0=85, f1=42, glide=0.45, decay=0.35), HIT, -5.5)
    ak.place(mix, ak.render(hand_bells, [(60, 0.0, 0.7, 106), (62, 0.12, 0.8, 110)], tail=0.7), HIT, -4.0)
    gliss2 = [(n, i * 0.05, 0.7, 96) for i, n in enumerate([62, 67, 69, 74, 76, 79, 81, 86, 88])]
    ak.place(mix, ak.render(harp, gliss2, tail=0.9), HIT + 0.04, -4.5)
    ak.place(mix, ak.render(mark_trees, [(62, 0.0, 1.3, 96)], tail=0.8), HIT + 0.02, -7.5)
    export_master_and_mp3("sfx_boss_purify", ak.master(ak.fade(hall_rev(mix, SR), 0.01, 0.45)), bitrate="128k")


def main():
    print("Loading SFZ instruments via sfizz...")
    harp = ak.load(r"VSCO-2-CE-1.1.0\Harp.sfz")
    flute = ak.load(r"VSCO-2-CE-1.1.0\FluteSusVib.sfz")
    marimba = ak.load(r"VSCO-2-CE-1.1.0\Marimba.sfz")
    woodblock = ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Woodblock.sfz")
    gong = ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Gong 1.sfz")
    mark_trees = ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Mark Trees.sfz")
    hand_bells = ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Bells, Nepalese.sfz")
    hand_chimes = ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Chimes.sfz")
    frame_drum = ak.load(r"VCSL-1.2.2-RC\Membranophones\Struck Membranophones\Frame Drum.sfz")
    ocean_drum = ak.load(r"VCSL-1.2.2-RC\Membranophones\Other Membranophones\Ocean Drum.sfz")

    bgm_wav, _ = make_bgm(harp, flute, marimba, frame_drum, woodblock, mark_trees, ocean_drum)
    make_all_sfx(harp, marimba, woodblock, gong, mark_trees, hand_bells, hand_chimes, frame_drum, ocean_drum)

    print("\n--- Loudness & Spectrogram Verification (BGM) ---")
    spec_png = MASTER_DIR / "bgm_spectrogram.png"
    ak.check(bgm_wav, bpm=100, png=str(spec_png))
    print("ALL AUDIO ASSETS GENERATED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
