"""
Offline studio audio generator for 《百鬼汤屋》 (Yokai Bathhouse)
Powered by sound-skills (sfizz + VSCO 2 CE + VCSL + pedalboard + FFmpeg).
Generates 3 distinct stylistic variations (A / B / C) for ALL 15 game audio categories
(14 SFX + 1 seamless looping BGM = 45 handcrafted MP3 assets):
  - Variant A: 温润和风原声 (Traditional acoustic Japanese bathhouse warmth)
  - Variant B: 清脆灵动俏皮 (Bright, snappy, playful indie/anime game feel)
  - Variant C: 厚实奇幻治愈 (Lush, dreamy Ghibli / cinematic hall resonance)
"""
import subprocess
import sys
from pathlib import Path
import numpy as np
from pedalboard import Pedalboard, Reverb, HighpassFilter, LowpassFilter, Compressor

sys.path.insert(0, r"C:\Users\Administrator\.gemini\config\plugins\sound-skills\skills\procedural-audio\scripts")
import audio_kit as ak

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_WEB_DIR = REPO_ROOT / "public" / "audio"
MASTER_DIR = Path(r"C:\Users\Administrator\.gemini\antigravity\brain\0b5d75f1-53e3-44db-ab80-c5a0b786dd2f\scratch\audio_masters_v2")
FFMPEG = r"C:\Users\Administrator\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe"

OUT_WEB_DIR.mkdir(parents=True, exist_ok=True)
MASTER_DIR.mkdir(parents=True, exist_ok=True)

SR = ak.SR  # 48000 Hz


def export_master_and_mp3(name: str, audio: np.ndarray, bitrate: str = "96k", target_lufs: float | None = None):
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


def wrap_seamless_loop(raw: np.ndarray, loop_dur: float) -> np.ndarray:
    """Fold reverb/release tail back onto start so the BGM loops with zero clicks."""
    n_loop = int(round(loop_dur * SR))
    looped = raw[:, :n_loop].copy()
    tail_len = min(raw.shape[1] - n_loop, n_loop)
    if tail_len > 0:
        looped[:, :tail_len] += raw[:, n_loop:n_loop + tail_len]
    return ak.fade(looped, fade_in=0.014, fade_out=0.014)


def make_bgm_variants(inst):
    """Generate 3 completely different seamless BGM loops (A / B / C)."""
    print("\n=== Rendering 3 BGM Styles (A / B / C) ===")
    wavs = {}

    # ------------------------------------------------------------------
    # BGM A: 古筝笛韵（经典和风） - 100 BPM D Yo Pentatonic (8 bars = 19.2s seamless)
    # ------------------------------------------------------------------
    BPM = 100.0
    B = 60.0 / BPM
    BAR = 4 * B
    LOOP_DUR = 8 * BAR  # 19.2s crisp, compact, melodic
    TAIL = 2.8

    chords_a = [
        [50, 57, 62, 69],  # D
        [55, 62, 67, 71],  # G
        [52, 59, 64, 67],  # Em
        [57, 64, 69, 74],  # A
    ]
    zither_notes, marimba_notes, drum_notes, wood_notes = [], [], [], []
    for bar in range(8):
        ch = chords_a[bar % 4]
        t0 = bar * BAR
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 12]
        for step, n in enumerate(arp):
            # Dan Tranh mapped 47..84
            n_safe = min(84, max(48, n))
            vel = 86 if step in (0, 4) else 68 + (step % 3) * 5
            zither_notes.append((n_safe, t0 + step * 0.5 * B, 0.85 * B, vel))
        marimba_notes.append((ch[0], t0, 1.2 * B, 84))
        marimba_notes.append((ch[1], t0 + 2.0 * B, 1.0 * B, 74))
        drum_notes.append((60, t0, 0.35, 70))
        drum_notes.append((63, t0 + 2.0 * B, 0.25, 56))
        if bar % 2 == 1:
            wood_notes.append((60, t0 + 3.5 * B, 0.14, 48))

    flute_mel_a = [
        (74, 0.0, 1.5, 86), (76, 1.5, 0.5, 78), (79, 2.0, 2.0, 90),
        (81, 4.0, 1.5, 92), (79, 5.5, 0.5, 82), (76, 6.0, 2.0, 84),
        (74, 8.0, 1.0, 82), (71, 9.0, 1.0, 78), (74, 10.0, 2.0, 86),
        (76, 12.0, 3.0, 84),
        (79, 16.0, 1.5, 90), (81, 17.5, 0.5, 84), (86, 18.0, 2.0, 94),
        (81, 20.0, 1.0, 88), (79, 21.0, 1.0, 82), (76, 22.0, 2.0, 84),
        (74, 24.0, 1.5, 84), (76, 25.5, 0.5, 78), (79, 26.0, 1.5, 86), (76, 27.5, 0.5, 76),
        (74, 28.0, 3.3, 86),
    ]
    s_zither = ak.render(inst["dan_tranh"], zither_notes, tail=TAIL)
    s_mar = ak.render(inst["marimba"], marimba_notes, tail=TAIL)
    s_flute = ak.render(inst["flute"], [(n, b * B, d * B, v) for n, b, d, v in flute_mel_a], tail=TAIL)
    s_drum = ak.render(inst["frame_drum"], drum_notes, tail=1.2)
    s_wood = ak.render(inst["woodblock"], wood_notes, tail=0.8)
    s_water = ak.render(inst["ocean_drum"], [(60, 0.0, 5.0, 68)], tail=1.2)
    s_chime = ak.render(inst["mark_trees"], [(64, 0.0, 2.0, 74)], tail=1.8)

    bus_a = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=85.0),
        LowpassFilter(cutoff_frequency_hz=9200.0),
        Reverb(room_size=0.60, damping=0.58, wet_level=0.32, dry_level=0.80, width=0.9),
        Compressor(threshold_db=-16.0, ratio=2.0, attack_ms=20.0, release_ms=180.0),
    ])
    mel_a = ak.timeline(LOOP_DUR + TAIL)
    ak.place(mel_a, s_zither, 0.0, -7.8)
    ak.place(mel_a, s_mar, 0.0, -9.5)
    ak.place(mel_a, s_flute, 0.0, -6.2)
    ak.place(mel_a, s_chime, 7.2 * BAR, -16.0)
    mel_a = bus_a(mel_a, SR)

    raw_a = ak.timeline(LOOP_DUR + TAIL)
    ak.place(raw_a, mel_a, 0.0, 0.0)
    ak.place(raw_a, s_drum, 0.0, -13.0)
    ak.place(raw_a, s_wood, 0.0, -16.5)
    for t in np.arange(0.0, LOOP_DUR, 4.8):
        ak.place(raw_a, ak.fade(s_water, 0.8, 0.8), t, -24.0)
    wavs["a"], _ = export_master_and_mp3(
        "bgm_a", ak.master(wrap_seamless_loop(raw_a, LOOP_DUR), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )

    # ------------------------------------------------------------------
    # BGM B: 灵动卡林巴（活泼俏皮） - 112 BPM G Major Pentatonic (8 bars = 17.14s)
    # ------------------------------------------------------------------
    BPM_B = 112.0
    BB = 60.0 / BPM_B
    BAR_B = 4 * BB
    LOOP_B = 8 * BAR_B
    # G major pentatonic: G4=67, A4=69, B4=71, D5=74, E5=76, G5=79, A5=81
    chords_b = [
        (43, [67, 71, 74, 79]),  # G
        (48, [64, 67, 72, 76]),  # C
        (45, [64, 69, 72, 76]),  # Am
        (50, [62, 69, 74, 78]),  # D
    ]
    kal_notes, cello_notes, vln_notes, clave_notes, slit_notes = [], [], [], [], []
    for bar in range(8):
        bass, chord = chords_b[bar % 4]
        t0 = bar * BAR_B
        # Bouncy indie-game pizzicato walking bass
        cello_notes.append((bass, t0, 0.55 * BB, 92))
        cello_notes.append((bass + 7, t0 + 1.5 * BB, 0.45 * BB, 78))
        cello_notes.append((bass, t0 + 2.0 * BB, 0.55 * BB, 88))
        cello_notes.append((bass + 12, t0 + 3.0 * BB, 0.45 * BB, 76))
        # Syncopated Kalimba pluck (safe 59..84)
        k_pat = [0, 2, 1, 3, 2, 0, 3, 1]
        for st, idx in enumerate(k_pat):
            note = min(84, max(59, chord[idx]))
            vel = 90 if st in (0, 3, 6) else 72
            kal_notes.append((note, t0 + st * 0.5 * BB, 0.45 * BB, vel))
        # Light pizzicato chords on offbeats
        for beat in (1.0, 3.0):
            for cn in chord[:3]:
                vln_notes.append((cn, t0 + beat * BB, 0.3 * BB, 68))
        # Cute wooden groove
        slit_notes.append((61, t0, 0.25, 76))
        slit_notes.append((60, t0 + 2.0 * BB, 0.22, 70))
        clave_notes.append((60, t0 + 1.0 * BB, 0.12, 62))
        clave_notes.append((61, t0 + 3.0 * BB, 0.12, 66))

    # Cheerful Spirited-Away Ocarina lead (safe 69..86!)
    oca_mel_b = [
        (74, 0.0, 0.75, 86), (76, 0.75, 0.75, 84), (79, 1.5, 1.0, 92), (81, 2.5, 1.0, 88),
        (79, 4.0, 1.0, 88), (76, 5.0, 0.75, 82), (74, 5.75, 1.75, 86),
        (72, 8.0, 1.0, 84), (74, 9.0, 0.75, 84), (76, 9.75, 1.25, 88), (79, 11.0, 0.75, 86),
        (74, 12.0, 3.0, 88),
        (79, 16.0, 1.0, 92), (81, 17.0, 0.75, 88), (83, 17.75, 1.25, 92), (81, 19.0, 0.75, 86),
        (79, 20.0, 1.25, 88), (76, 21.25, 0.75, 82), (79, 22.0, 1.5, 88),
        (76, 24.0, 1.0, 84), (74, 25.0, 1.0, 84), (71, 26.0, 1.0, 82), (74, 27.0, 1.0, 86),
        (79, 28.0, 3.0, 90),
    ]
    s_kal = ak.render(inst["kalimba"], kal_notes, tail=2.2)
    s_cel = ak.render(inst["cello_pizz"], cello_notes, tail=1.8)
    s_vln = ak.render(inst["violin_pizz"], vln_notes, tail=1.5)
    s_oca = ak.render(inst["ocarina"], [(n, b * BB, d * BB, v) for n, b, d, v in oca_mel_b], tail=2.2)
    s_slit = ak.render(inst["slit_drum"], slit_notes, tail=1.0)
    s_clv = ak.render(inst["claves"], clave_notes, tail=0.8)

    bus_b = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=75.0),
        LowpassFilter(cutoff_frequency_hz=11000.0),
        Reverb(room_size=0.40, damping=0.52, wet_level=0.22, dry_level=0.86, width=0.85),
        Compressor(threshold_db=-15.0, ratio=2.2, attack_ms=15.0, release_ms=150.0),
    ])
    mel_b = ak.timeline(LOOP_B + 2.5)
    ak.place(mel_b, s_kal, 0.0, -7.0)
    ak.place(mel_b, s_cel, 0.0, -7.5)
    ak.place(mel_b, s_vln, 0.0, -10.5)
    ak.place(mel_b, s_oca, 0.0, -6.5)
    mel_b = bus_b(mel_b, SR)

    raw_b = ak.timeline(LOOP_B + 2.5)
    ak.place(raw_b, mel_b, 0.0, 0.0)
    ak.place(raw_b, s_slit, 0.0, -11.5)
    ak.place(raw_b, s_clv, 0.0, -15.5)
    wavs["b"], _ = export_master_and_mp3(
        "bgm_b", ak.master(wrap_seamless_loop(raw_b, LOOP_B), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )

    # ------------------------------------------------------------------
    # BGM C: 星空钢琴（治愈梦幻久石让风） - 84 BPM Dmaj9 Lush Sway (8 bars = 22.86s)
    # ------------------------------------------------------------------
    BPM_C = 84.0
    BC = 60.0 / BPM_C
    BAR_C = 4 * BC
    LOOP_C = 8 * BAR_C
    TAIL_C = 3.2

    prog_c = [
        [50, 57, 62, 66, 69],  # Dmaj
        [47, 54, 59, 62, 66],  # Bm7
        [43, 50, 55, 59, 62],  # Gmaj7
        [45, 52, 57, 61, 64],  # A
    ]
    piano_notes, vibe_notes, fharp_notes = [], [], []
    for bar in range(8):
        ch = prog_c[bar % 4]
        t0 = bar * BAR_C
        # Flowing gentle Hisaishi-style piano left-hand arpeggio
        lh = [ch[0], ch[1], ch[2], ch[3], ch[4], ch[3], ch[2], ch[1]]
        for st, n in enumerate(lh):
            vel = 76 if st == 0 else 60 + (st % 2) * 6
            piano_notes.append((n, t0 + st * 0.5 * BC, 1.3 * BC, vel))
        # Starry Vibraphone shimmer chord on beat 1 & 3 (safe 53..89)
        vibe_notes.append((ch[2] + 12, t0, 2.2 * BC, 68))
        vibe_notes.append((ch[4] + 12, t0 + 2.0 * BC, 1.8 * BC, 62))
        # Delicate Folk Harp sparkle on every second bar
        if bar % 2 == 0:
            for j, hn in enumerate([ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[4] + 12]):
                fharp_notes.append((hn, t0 + (2.5 + j * 0.25) * BC, 1.2 * BC, 66))

    # Nostalgic right-hand Steinway melody
    piano_mel_c = [
        (74, 0.0, 1.5, 84), (78, 1.5, 0.5, 76), (81, 2.0, 2.0, 88),
        (78, 4.0, 1.5, 82), (76, 5.5, 0.5, 76), (74, 6.0, 2.0, 82),
        (71, 8.0, 1.5, 80), (74, 9.5, 0.5, 76), (76, 10.0, 2.0, 84),
        (73, 12.0, 3.0, 80),
        (74, 16.0, 1.0, 86), (78, 17.0, 1.0, 84), (83, 18.0, 2.0, 90),
        (81, 20.0, 1.5, 86), (78, 21.5, 0.5, 78), (74, 22.0, 2.0, 84),
        (71, 24.0, 1.0, 80), (74, 25.0, 1.0, 82), (76, 26.0, 1.5, 84), (74, 27.5, 0.5, 76),
        (74, 28.0, 3.5, 82),
    ]
    for n, b, d, v in piano_mel_c:
        piano_notes.append((n, b * BC, d * BC, v))

    s_piano = ak.render(inst["piano"], piano_notes, tail=TAIL_C)
    s_vibe = ak.render(inst["vibe"], vibe_notes, tail=TAIL_C)
    s_fharp = ak.render(inst["folk_harp"], fharp_notes, tail=TAIL_C)
    s_bt = ak.render(inst["bell_tree"], [(60, 0.0, 1.8, 70)], tail=1.8)

    bus_c = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=65.0),
        LowpassFilter(cutoff_frequency_hz=9600.0),
        Reverb(room_size=0.72, damping=0.52, wet_level=0.38, dry_level=0.76, width=0.95),
        Compressor(threshold_db=-16.0, ratio=2.0, attack_ms=25.0, release_ms=200.0),
    ])
    raw_c = ak.timeline(LOOP_C + TAIL_C)
    ak.place(raw_c, s_piano, 0.0, -5.5)
    ak.place(raw_c, s_vibe, 0.0, -10.0)
    ak.place(raw_c, s_fharp, 0.0, -11.5)
    ak.place(raw_c, s_bt, 3.5 * BAR_C, -17.5)
    ak.place(raw_c, s_bt, 7.5 * BAR_C, -17.5)
    raw_c = bus_c(raw_c, SR)
    for t in np.arange(0.0, LOOP_C, 4.8):
        ak.place(raw_c, ak.fade(s_water, 0.9, 0.9), t, -25.0)

    wavs["c"], _ = export_master_and_mp3(
        "bgm_c", ak.master(wrap_seamless_loop(raw_c, LOOP_C), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )
    return wavs


def make_all_sfx_variants(inst):
    """Generate 3 genuinely distinct variations (a / b / c) for all 14 SFX categories (42 MP3s)."""
    print("\n=== Rendering 14 SFX Categories x 3 Variants = 42 MP3s ===")
    soft_rev = Pedalboard([Reverb(room_size=0.40, damping=0.60, wet_level=0.22, dry_level=0.88)])
    bright_rev = Pedalboard([Reverb(room_size=0.32, damping=0.45, wet_level=0.18, dry_level=0.92)])
    hall_rev = Pedalboard([Reverb(room_size=0.72, damping=0.48, wet_level=0.38, dry_level=0.80)])

    def xylo(note):
        # Probed: VCSL Xylophone sounds +12 semitones above MIDI note!
        return max(55, min(97, note - 12))

    # ================================================================
    # 1. STEP (Footstep: A wooden geta / B crisp bamboo clog / C cozy tatami)
    # ================================================================
    mix = ak.timeline(0.28)
    ak.place(mix, ak.render(inst["woodblock"], [(60, 0.0, 0.12, 78)], tail=0.2), 0.0, -5.0)
    ak.place(mix, ak.render(inst["frame_drum"], [(62, 0.0, 0.12, 64)], tail=0.2), 0.0, -9.0)
    mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=2400.0), HighpassFilter(cutoff_frequency_hz=90.0)])(mix, SR)
    export_master_and_mp3("sfx_step_a", ak.master(ak.fade(mix, 0.002, 0.06)))

    mix = ak.timeline(0.24)
    ak.place(mix, ak.render(inst["claves"], [(60, 0.0, 0.10, 74)], tail=0.15), 0.0, -6.5)
    ak.place(mix, ak.render(inst["woodblock"], [(62, 0.005, 0.10, 68)], tail=0.15), 0.0, -8.0)
    mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=4800.0), HighpassFilter(cutoff_frequency_hz=180.0)])(mix, SR)
    export_master_and_mp3("sfx_step_b", ak.master(ak.fade(mix, 0.002, 0.05)))

    mix = ak.timeline(0.28)
    ak.place(mix, ak.render(inst["slit_drum"], [(61, 0.0, 0.14, 70)], tail=0.18), 0.0, -6.0)
    ak.place(mix, ak.render(inst["frame_drum"], [(62, 0.0, 0.14, 72)], tail=0.18), 0.0, -7.5)
    mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=1250.0), HighpassFilter(cutoff_frequency_hz=65.0)])(mix, SR)
    export_master_and_mp3("sfx_step_c", ak.master(ak.fade(mix, 0.003, 0.07)))

    # ================================================================
    # 2. PICKUP (A woodblock+marimba / B claves+kalimba / C dan tranh+cymbal)
    # ================================================================
    mix = ak.timeline(0.38)
    ak.place(mix, ak.render(inst["woodblock"], [(61, 0.0, 0.12, 85)], tail=0.2), 0.0, -5.0)
    ak.place(mix, ak.render(inst["marimba"], [(74, 0.03, 0.2, 88), (81, 0.09, 0.24, 82)], tail=0.3), 0.0, -6.0)
    export_master_and_mp3("sfx_pickup_a", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.08)))

    mix = ak.timeline(0.38)
    ak.place(mix, ak.render(inst["claves"], [(61, 0.0, 0.10, 82)], tail=0.15), 0.0, -6.5)
    ak.place(mix, ak.render(inst["kalimba"], [(67, 0.02, 0.18, 92), (71, 0.07, 0.18, 94), (74, 0.12, 0.22, 96)], tail=0.25), 0.0, -4.5)
    export_master_and_mp3("sfx_pickup_b", ak.master(ak.fade(bright_rev(mix, SR), 0.002, 0.07)))

    mix = ak.timeline(0.45)
    ak.place(mix, ak.render(inst["dan_tranh"], [(62, 0.0, 0.22, 88), (69, 0.05, 0.24, 92), (74, 0.11, 0.28, 96)], tail=0.3), 0.0, -4.5)
    ak.place(mix, ak.render(inst["finger_cym"], [(60, 0.10, 0.25, 66)], tail=0.3), 0.0, -14.0)
    export_master_and_mp3("sfx_pickup_c", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.10)))

    # ================================================================
    # 3. SPLASH (A classic spring splash / B bubbly pop / C lush deep spring)
    # ================================================================
    mix = ak.timeline(1.05)
    ak.place(mix, ak.fade(ak.noise_sweep(0.42, f0=1800, f1=420, width_oct=1.3, curve=0.6, seed=11), 0.01, 0.18), 0.0, -4.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.36, f0=360, f1=2200, width_oct=0.9, curve=1.4, seed=22), 0.02, 0.14), 0.06, -7.5)
    ak.place(mix, ak.render(inst["ocean_drum"], [(60, 0.0, 0.65, 95)], tail=0.4), 0.02, -9.0)
    ak.place(mix, ak.render(inst["hand_chimes"], [(74, 0.08, 0.45, 76), (81, 0.18, 0.55, 82)], tail=0.45), 0.0, -10.5)
    export_master_and_mp3("sfx_splash_a", ak.master(ak.fade(soft_rev(mix, SR), 0.005, 0.18)))

    mix = ak.timeline(0.85)
    # Cute rising bubble "bloop!" + bright sparkle droplet
    bloop1 = ak.sub_drop(seconds=0.18, f0=190.0, f1=540.0, glide=0.11, decay=0.09, drive=1.1)
    bloop2 = ak.sub_drop(seconds=0.16, f0=290.0, f1=780.0, glide=0.10, decay=0.08, drive=1.1)
    ak.place(mix, bloop1, 0.0, -4.5)
    ak.place(mix, bloop2, 0.11, -5.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.30, f0=2600, f1=900, width_oct=1.1, curve=0.5, seed=14), 0.01, 0.12), 0.02, -7.0)
    ak.place(mix, ak.render(inst["kalimba"], [(74, 0.10, 0.25, 90), (79, 0.18, 0.30, 94)], tail=0.35), 0.0, -6.0)
    ak.place(mix, ak.render(inst["triangles"], [(65, 0.18, 0.45, 76)], tail=0.4), 0.0, -12.0)
    export_master_and_mp3("sfx_splash_b", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.15)))

    mix = ak.timeline(1.25)
    ak.place(mix, ak.sub_drop(seconds=0.35, f0=140.0, f1=62.0, glide=0.20, decay=0.16, drive=1.2), 0.0, -6.5)
    ak.place(mix, ak.render(inst["ocean_drum"], [(60, 0.0, 0.90, 108)], tail=0.5), 0.0, -5.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.55, f0=1200, f1=320, width_oct=1.4, curve=0.5, seed=19), 0.02, 0.25), 0.01, -6.0)
    ak.place(mix, ak.render(inst["vibe"], [(62, 0.06, 0.7, 82), (69, 0.14, 0.7, 86), (76, 0.22, 0.8, 88)], tail=0.6), 0.0, -7.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(62, 0.15, 0.65, 72)], tail=0.5), 0.0, -13.0)
    export_master_and_mp3("sfx_splash_c", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.24)))

    # ================================================================
    # 4. SCRUB (A bamboo brush / B bubbly sponge pop / C warm towel)
    # ================================================================
    mix = ak.timeline(0.36)
    ak.place(mix, ak.fade(ak.noise_sweep(0.14, f0=1200, f1=4200, width_oct=0.85, curve=0.9, seed=31), 0.01, 0.04), 0.0, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.15, f0=3800, f1=1400, width_oct=0.85, curve=0.7, seed=32), 0.01, 0.05), 0.15, -5.5)
    export_master_and_mp3("sfx_scrub_a", ak.master(ak.fade(mix, 0.004, 0.05)))

    mix = ak.timeline(0.34)
    ak.place(mix, ak.fade(ak.noise_sweep(0.12, f0=1800, f1=5200, width_oct=0.75, curve=0.8, seed=33), 0.01, 0.04), 0.0, -6.5)
    ak.place(mix, ak.sub_drop(seconds=0.11, f0=320.0, f1=980.0, glide=0.07, decay=0.05, drive=1.0), 0.06, -6.0)
    ak.place(mix, ak.sub_drop(seconds=0.10, f0=420.0, f1=1220.0, glide=0.06, decay=0.05, drive=1.0), 0.16, -6.5)
    ak.place(mix, ak.render(inst["xylo"], [(xylo(86), 0.18, 0.08, 66)], tail=0.12), 0.0, -11.5)
    export_master_and_mp3("sfx_scrub_b", ak.master(ak.fade(mix, 0.003, 0.05)))

    mix = ak.timeline(0.40)
    ak.place(mix, ak.fade(ak.noise_sweep(0.17, f0=650, f1=2100, width_oct=1.05, curve=0.7, seed=35), 0.015, 0.06), 0.0, -5.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.17, f0=1900, f1=720, width_oct=1.05, curve=0.6, seed=36), 0.015, 0.06), 0.17, -5.8)
    ak.place(mix, ak.render(inst["ocean_drum"], [(61, 0.0, 0.30, 74)], tail=0.15), 0.0, -11.0)
    export_master_and_mp3("sfx_scrub_c", ak.master(ak.fade(mix, 0.005, 0.06)))

    # ================================================================
    # 5. CLEAN (A hand chimes+mark trees / B xylophone+triangle / C piano+vibe+bell tree)
    # ================================================================
    mix = ak.timeline(1.30)
    ak.place(mix, ak.render(inst["mark_trees"], [(62, 0.0, 0.85, 92)], tail=0.5), 0.0, -8.0)
    ak.place(mix, ak.render(inst["hand_chimes"], [(74, 0.0, 0.5, 88), (79, 0.09, 0.55, 90), (86, 0.18, 0.7, 96)], tail=0.55), 0.0, -4.0)
    export_master_and_mp3("sfx_clean_a", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.24)))

    mix = ak.timeline(1.05)
    ak.place(mix, ak.render(inst["xylo"], [(xylo(74), 0.0, 0.18, 92), (xylo(78), 0.07, 0.18, 94), (xylo(81), 0.14, 0.20, 96), (xylo(86), 0.21, 0.30, 102)], tail=0.4), 0.0, -4.0)
    ak.place(mix, ak.render(inst["triangles"], [(69, 0.21, 0.60, 92)], tail=0.45), 0.0, -6.5)
    export_master_and_mp3("sfx_clean_b", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.18)))

    mix = ak.timeline(1.45)
    ak.place(mix, ak.render(inst["piano"], [(62, 0.0, 0.7, 86), (69, 0.06, 0.7, 88), (74, 0.12, 0.8, 92), (78, 0.18, 0.9, 94)], tail=0.6), 0.0, -5.0)
    ak.place(mix, ak.render(inst["vibe"], [(74, 0.05, 0.9, 86), (81, 0.16, 1.0, 90)], tail=0.65), 0.0, -6.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.08, 0.9, 84)], tail=0.55), 0.0, -10.5)
    export_master_and_mp3("sfx_clean_c", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.26)))

    # ================================================================
    # 6. COAL (A warm roar / B snappy wood+crackle / C deep hearth boom)
    # ================================================================
    mix = ak.timeline(0.95)
    ak.place(mix, ak.fade(ak.noise_sweep(0.55, f0=220, f1=1100, width_oct=1.2, curve=0.7, seed=41), 0.02, 0.25), 0.02, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.28, f0=2600, f1=5200, width_oct=0.7, curve=1.2, seed=42), 0.01, 0.12), 0.12, -10.5)
    ak.place(mix, ak.sub_drop(seconds=0.42, f0=115.0, f1=52.0, glide=0.25, decay=0.18, drive=1.3), 0.0, -6.5)
    export_master_and_mp3("sfx_coal_a", ak.master(ak.fade(mix, 0.004, 0.16)))

    mix = ak.timeline(0.82)
    ak.place(mix, ak.render(inst["woodblock"], [(60, 0.0, 0.10, 88), (61, 0.06, 0.10, 82)], tail=0.14), 0.0, -6.0)
    ak.place(mix, ak.render(inst["slit_drum"], [(61, 0.03, 0.14, 86)], tail=0.18), 0.0, -7.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.42, f0=650, f1=3400, width_oct=1.0, curve=0.9, seed=44), 0.01, 0.18), 0.08, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.25, f0=4200, f1=7200, width_oct=0.6, curve=1.1, seed=45), 0.01, 0.10), 0.15, -8.5)
    export_master_and_mp3("sfx_coal_b", ak.master(ak.fade(mix, 0.003, 0.14)))

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["frame_drum"], [(60, 0.0, 0.35, 106)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.sub_drop(seconds=0.75, f0=135.0, f1=42.0, glide=0.40, decay=0.32, drive=1.5), 0.0, -4.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.80, f0=160, f1=880, width_oct=1.3, curve=0.6, seed=48), 0.04, 0.32), 0.04, -5.0)
    export_master_and_mp3("sfx_coal_c", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.22)))

    # ================================================================
    # 7. COIN (A Nepalese bells / B bright silver clink / C wooden abacus + vibe)
    # ================================================================
    mix = ak.timeline(0.75)
    ak.place(mix, ak.render(inst["hand_bells"], [(60, 0.0, 0.45, 92), (62, 0.08, 0.5, 96)], tail=0.4), 0.0, -6.0)
    ak.place(mix, ak.render(inst["hand_chimes"], [(86, 0.0, 0.35, 88), (93, 0.08, 0.45, 94)], tail=0.4), 0.0, -5.0)
    export_master_and_mp3("sfx_coin_a", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.15)))

    mix = ak.timeline(0.68)
    ak.place(mix, ak.render(inst["finger_cym"], [(60, 0.0, 0.35, 94)], tail=0.35), 0.0, -5.5)
    ak.place(mix, ak.render(inst["triangles"], [(65, 0.06, 0.40, 92), (69, 0.13, 0.45, 96)], tail=0.35), 0.0, -5.0)
    ak.place(mix, ak.render(inst["xylo"], [(xylo(86), 0.0, 0.12, 82), (xylo(93), 0.07, 0.16, 88)], tail=0.22), 0.0, -7.0)
    export_master_and_mp3("sfx_coin_b", ak.master(ak.fade(bright_rev(mix, SR), 0.002, 0.14)))

    mix = ak.timeline(0.85)
    ak.place(mix, ak.render(inst["claves"], [(60, 0.0, 0.08, 86), (61, 0.05, 0.08, 90)], tail=0.14), 0.0, -5.5)
    ak.place(mix, ak.render(inst["vibe"], [(74, 0.06, 0.5, 90), (81, 0.12, 0.55, 96)], tail=0.45), 0.0, -4.5)
    ak.place(mix, ak.render(inst["dan_tranh"], [(81, 0.12, 0.45, 92)], tail=0.4), 0.0, -7.5)
    export_master_and_mp3("sfx_coin_c", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.18)))

    # ================================================================
    # 8. COIN_BIG (A harp gliss+bells / B kalimba+xylo burst / C dan tranh+piano+bell tree)
    # ================================================================
    mix = ak.timeline(1.60)
    gliss = [(n, i * 0.055, 0.55, 92) for i, n in enumerate([62, 64, 67, 69, 74, 76, 79, 81, 86])]
    ak.place(mix, ak.render(inst["harp"], gliss, tail=0.7), 0.0, -5.5)
    ak.place(mix, ak.render(inst["hand_bells"], [(60, 0.04, 0.5, 95), (61, 0.16, 0.5, 95), (62, 0.28, 0.6, 102)], tail=0.5), 0.0, -5.0)
    ak.place(mix, ak.render(inst["mark_trees"], [(62, 0.1, 0.9, 86)], tail=0.6), 0.0, -9.5)
    export_master_and_mp3("sfx_coin_big_a", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.28)))

    mix = ak.timeline(1.35)
    k_run = [(n, i * 0.05, 0.30, 94) for i, n in enumerate([67, 69, 71, 74, 76, 79, 81, 83])]
    x_run = [(xylo(n), i * 0.05 + 0.03, 0.22, 92) for i, n in enumerate([74, 76, 79, 81, 86, 88])]
    ak.place(mix, ak.render(inst["kalimba"], k_run, tail=0.45), 0.0, -4.5)
    ak.place(mix, ak.render(inst["xylo"], x_run, tail=0.45), 0.0, -5.0)
    ak.place(mix, ak.render(inst["triangles"], [(60, 0.08, 0.4, 88), (65, 0.22, 0.45, 92), (69, 0.36, 0.6, 98)], tail=0.5), 0.0, -6.5)
    ak.place(mix, ak.render(inst["finger_cym"], [(60, 0.34, 0.55, 90)], tail=0.45), 0.0, -9.0)
    export_master_and_mp3("sfx_coin_big_b", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.22)))

    mix = ak.timeline(1.75)
    dt_run = [(n, i * 0.055, 0.55, 94) for i, n in enumerate([57, 62, 64, 69, 74, 76, 81, 84])]
    ak.place(mix, ak.render(inst["dan_tranh"], dt_run, tail=0.7), 0.0, -4.5)
    ak.place(mix, ak.render(inst["piano"], [(62, 0.12, 0.9, 92), (69, 0.18, 0.9, 92), (74, 0.24, 1.0, 96), (81, 0.30, 1.1, 100)], tail=0.75), 0.0, -5.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(61, 0.08, 1.1, 88)], tail=0.65), 0.0, -9.5)
    ak.place(mix, ak.render(inst["hand_bells"], [(62, 0.28, 0.7, 98)], tail=0.6), 0.0, -6.5)
    export_master_and_mp3("sfx_coin_big_c", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.30)))

    # ================================================================
    # 9. CATCH_FAKE (A kabuki woodblock / B cheeky pizz+claves / C dramatic gavel+zither)
    # ================================================================
    mix = ak.timeline(1.00)
    ak.place(mix, ak.render(inst["woodblock"], [(62, 0.0, 0.12, 110), (62, 0.11, 0.12, 118)], tail=0.2), 0.0, -3.5)
    ak.place(mix, ak.render(inst["marimba"], [(67, 0.16, 0.2, 94), (74, 0.24, 0.25, 98), (79, 0.32, 0.35, 105)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.render(inst["hand_bells"], [(62, 0.32, 0.5, 95)], tail=0.4), 0.0, -6.5)
    export_master_and_mp3("sfx_catch_fake_a", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.18)))

    mix = ak.timeline(0.92)
    ak.place(mix, ak.render(inst["claves"], [(60, 0.0, 0.08, 108), (61, 0.09, 0.08, 116)], tail=0.16), 0.0, -4.0)
    ak.place(mix, ak.render(inst["violin_pizz"], [(67, 0.13, 0.16, 100), (71, 0.20, 0.16, 104), (74, 0.27, 0.20, 108), (79, 0.34, 0.28, 114)], tail=0.35), 0.0, -4.5)
    ak.place(mix, ak.render(inst["triangles"], [(69, 0.34, 0.45, 96)], tail=0.4), 0.0, -7.5)
    export_master_and_mp3("sfx_catch_fake_b", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.16)))

    mix = ak.timeline(1.20)
    ak.place(mix, ak.render(inst["slit_drum"], [(61, 0.0, 0.16, 118), (60, 0.10, 0.16, 122)], tail=0.25), 0.0, -3.5)
    ak.place(mix, ak.render(inst["frame_drum"], [(60, 0.10, 0.28, 112)], tail=0.35), 0.0, -5.5)
    ak.place(mix, ak.render(inst["dan_tranh"], [(62, 0.14, 0.45, 105), (69, 0.20, 0.45, 108), (74, 0.26, 0.55, 112)], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.render(inst["gong2"], [(63, 0.16, 0.75, 86)], tail=0.6), 0.0, -10.0)
    export_master_and_mp3("sfx_catch_fake_c", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.22)))

    # ================================================================
    # 10. GONG (A classic temple gong / B kagura rapid drum+bright gong / C colossal deep gong)
    # ================================================================
    mix = ak.timeline(3.0)
    ak.place(mix, ak.render(inst["gong1"], [(60, 0.0, 2.3, 114)], tail=1.3), 0.0, -2.5)
    ak.place(mix, ak.sub_drop(seconds=1.1, f0=78.0, f1=44.0, glide=0.65, decay=0.42, drive=1.35), 0.0, -9.0)
    export_master_and_mp3("sfx_gong_a", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.50)), bitrate="112k")

    mix = ak.timeline(2.5)
    ak.place(mix, ak.render(inst["frame_drum"], [(62, 0.0, 0.14, 92), (63, 0.13, 0.14, 100), (60, 0.26, 0.45, 118)], tail=0.5), 0.0, -4.0)
    ak.place(mix, ak.render(inst["gong2"], [(62, 0.26, 1.7, 108)], tail=1.0), 0.0, -3.0)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.30, 1.2, 84)], tail=0.8), 0.0, -10.5)
    export_master_and_mp3("sfx_gong_b", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.42)), bitrate="112k")

    mix = ak.timeline(3.3)
    ak.place(mix, ak.render(inst["gong2"], [(61, 0.0, 2.6, 120)], tail=1.4), 0.0, -2.5)
    ak.place(mix, ak.render(inst["gong1"], [(61, 0.03, 2.3, 98)], tail=1.2), 0.0, -7.5)
    ak.place(mix, ak.sub_drop(seconds=1.4, f0=68.0, f1=34.0, glide=0.85, decay=0.55, drive=1.5), 0.0, -6.0)
    export_master_and_mp3("sfx_gong_c", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.58)), bitrate="112k")

    # ================================================================
    # 11. BELL_START (A bells+harp / B sunny wind-chime+kalimba / C grand koto+piano)
    # ================================================================
    mix = ak.timeline(2.0)
    ak.place(mix, ak.render(inst["hand_bells"], [(60, 0.0, 0.8, 100), (62, 0.22, 0.9, 105)], tail=0.6), 0.0, -4.5)
    ak.place(mix, ak.render(inst["harp"], [(62, 0.08, 0.8, 92), (69, 0.18, 0.8, 92), (74, 0.28, 0.9, 96), (76, 0.38, 0.9, 96), (81, 0.48, 1.1, 100)], tail=0.8), 0.0, -5.0)
    ak.place(mix, ak.render(inst["mark_trees"], [(60, 0.2, 1.2, 85)], tail=0.7), 0.0, -10.0)
    export_master_and_mp3("sfx_bell_start_a", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.34)))

    mix = ak.timeline(1.8)
    ak.place(mix, ak.render(inst["triangles"], [(65, 0.0, 0.55, 92), (69, 0.16, 0.65, 98)], tail=0.5), 0.0, -5.5)
    ak.place(mix, ak.render(inst["finger_cym"], [(60, 0.08, 0.6, 86)], tail=0.5), 0.0, -9.0)
    ak.place(mix, ak.render(inst["folk_harp"], [(67, 0.08, 0.6, 90), (71, 0.16, 0.6, 92), (74, 0.24, 0.7, 96), (79, 0.32, 0.85, 100)], tail=0.65), 0.0, -4.8)
    ak.place(mix, ak.render(inst["kalimba"], [(74, 0.24, 0.45, 90), (79, 0.36, 0.65, 96)], tail=0.5), 0.0, -6.5)
    export_master_and_mp3("sfx_bell_start_b", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.30)))

    mix = ak.timeline(2.2)
    ak.place(mix, ak.render(inst["dan_tranh"], [(50, 0.0, 0.9, 92), (57, 0.08, 0.9, 92), (62, 0.16, 0.9, 95), (69, 0.24, 1.0, 96), (74, 0.32, 1.1, 100), (81, 0.42, 1.2, 102)], tail=0.8), 0.0, -4.5)
    ak.place(mix, ak.render(inst["piano"], [(62, 0.18, 1.1, 88), (69, 0.28, 1.1, 90), (74, 0.38, 1.2, 94)], tail=0.8), 0.0, -6.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.15, 1.3, 86)], tail=0.7), 0.0, -10.0)
    export_master_and_mp3("sfx_bell_start_c", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.38)))

    # ================================================================
    # 12. TEA_PERFECT (A golden chimes+harp / B arcade-cozy kalimba+xylo / C heavenly vibe+piano)
    # ================================================================
    mix = ak.timeline(1.30)
    ak.place(mix, ak.render(inst["hand_chimes"], [(74, 0.0, 0.45, 92), (81, 0.07, 0.5, 96), (86, 0.14, 0.65, 104), (93, 0.21, 0.75, 108)], tail=0.5), 0.0, -3.5)
    ak.place(mix, ak.render(inst["harp"], [(74, 0.0, 0.6, 95), (81, 0.07, 0.6, 95), (86, 0.14, 0.8, 102)], tail=0.5), 0.0, -6.0)
    export_master_and_mp3("sfx_tea_perfect_a", ak.master(ak.fade(hall_rev(mix, SR), 0.003, 0.22)))

    mix = ak.timeline(1.05)
    ak.place(mix, ak.render(inst["kalimba"], [(71, 0.0, 0.22, 94), (74, 0.06, 0.22, 96), (79, 0.12, 0.35, 102)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.render(inst["xylo"], [(xylo(79), 0.06, 0.18, 92), (xylo(83), 0.12, 0.22, 96), (xylo(86), 0.18, 0.35, 104)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.render(inst["triangles"], [(69, 0.18, 0.60, 102)], tail=0.45), 0.0, -5.5)
    export_master_and_mp3("sfx_tea_perfect_b", ak.master(ak.fade(bright_rev(mix, SR), 0.002, 0.18)))

    mix = ak.timeline(1.45)
    ak.place(mix, ak.render(inst["vibe"], [(69, 0.0, 0.8, 90), (74, 0.07, 0.85, 94), (78, 0.14, 0.95, 96), (81, 0.21, 1.05, 100)], tail=0.6), 0.0, -4.5)
    ak.place(mix, ak.render(inst["piano"], [(74, 0.08, 0.9, 88), (81, 0.18, 1.0, 94)], tail=0.6), 0.0, -6.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(63, 0.05, 0.95, 84)], tail=0.55), 0.0, -10.5)
    export_master_and_mp3("sfx_tea_perfect_c", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.26)))

    # ================================================================
    # 13. TEA_MISS (A soft drum+marimba / B comedic slit+pizz / C gentle wood+cello)
    # ================================================================
    mix = ak.timeline(0.55)
    ak.place(mix, ak.render(inst["frame_drum"], [(62, 0.0, 0.2, 95)], tail=0.25), 0.0, -4.0)
    ak.place(mix, ak.render(inst["marimba"], [(57, 0.0, 0.25, 86), (52, 0.12, 0.3, 80)], tail=0.25), 0.0, -5.5)
    export_master_and_mp3("sfx_tea_miss_a", ak.master(ak.fade(mix, 0.003, 0.12)))

    mix = ak.timeline(0.56)
    ak.place(mix, ak.render(inst["slit_drum"], [(60, 0.0, 0.14, 96), (61, 0.13, 0.18, 92)], tail=0.22), 0.0, -4.5)
    ak.place(mix, ak.render(inst["cello_pizz"], [(57, 0.0, 0.18, 92), (53, 0.13, 0.24, 88)], tail=0.25), 0.0, -5.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.22, f0=2200, f1=650, width_oct=1.0, curve=0.5, seed=61), 0.01, 0.09), 0.08, -11.5)
    export_master_and_mp3("sfx_tea_miss_b", ak.master(ak.fade(mix, 0.003, 0.10)))

    mix = ak.timeline(0.62)
    ak.place(mix, ak.render(inst["woodblock"], [(60, 0.0, 0.12, 82)], tail=0.18), 0.0, -6.5)
    ak.place(mix, ak.render(inst["cello_pizz"], [(55, 0.02, 0.24, 94), (50, 0.16, 0.30, 88)], tail=0.3), 0.0, -4.0)
    ak.place(mix, ak.sub_drop(seconds=0.28, f0=120.0, f1=62.0, glide=0.20, decay=0.14, drive=1.1), 0.02, -9.5)
    export_master_and_mp3("sfx_tea_miss_c", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.14)))

    # ================================================================
    # 14. BOSS_PURIFY (A reverse gong+harp / B festival drum+xylo / C epic Ghibli ascension)
    # ================================================================
    HIT = 0.85
    mix = ak.timeline(HIT + 2.5)
    raw_gong = ak.render(inst["gong1"], [(60, 0.0, 1.4, 108)], tail=1.2)
    rev_swell = ak.reverse(raw_gong)[:, -int(0.82 * SR):]
    ak.place(mix, ak.fade(rev_swell, fade_in=0.25), HIT - rev_swell.shape[1] / SR, -7.5)
    ak.place(mix, ak.noise_sweep(HIT, f0=350, f1=6500, curve=2.0, seed=77), 0.0, -11.0)
    ak.place(mix, ak.sub_drop(seconds=0.9, f0=85, f1=42, glide=0.45, decay=0.35), HIT, -5.5)
    ak.place(mix, ak.render(inst["hand_bells"], [(60, 0.0, 0.7, 106), (62, 0.12, 0.8, 110)], tail=0.7), HIT, -4.0)
    gliss2 = [(n, i * 0.05, 0.7, 96) for i, n in enumerate([62, 67, 69, 74, 76, 79, 81, 86, 88])]
    ak.place(mix, ak.render(inst["harp"], gliss2, tail=0.9), HIT + 0.04, -4.5)
    ak.place(mix, ak.render(inst["mark_trees"], [(62, 0.0, 1.3, 96)], tail=0.8), HIT + 0.02, -7.5)
    export_master_and_mp3("sfx_boss_purify_a", ak.master(ak.fade(hall_rev(mix, SR), 0.01, 0.44)), bitrate="112k")

    HIT_B = 0.60
    mix = ak.timeline(HIT_B + 2.2)
    roll = [(62 if i % 2 == 0 else 63, i * 0.085, 0.10, 72 + i * 7) for i in range(7)]
    ak.place(mix, ak.render(inst["frame_drum"], roll + [(60, HIT_B, 0.45, 118)], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.noise_sweep(HIT_B, f0=600, f1=7500, curve=1.8, seed=78), 0.0, -12.0)
    x_fan = [(xylo(n), i * 0.06, 0.25, 98) for i, n in enumerate([67, 71, 74, 79, 83, 86, 91])]
    k_fan = [(n, i * 0.06, 0.35, 96) for i, n in enumerate([67, 71, 74, 79, 83])]
    ak.place(mix, ak.render(inst["xylo"], x_fan, tail=0.6), HIT_B + 0.02, -4.2)
    ak.place(mix, ak.render(inst["kalimba"], k_fan, tail=0.6), HIT_B + 0.02, -5.0)
    ak.place(mix, ak.render(inst["triangles"], [(60, 0.0, 0.5, 96), (65, 0.18, 0.6, 100), (69, 0.36, 0.9, 108)], tail=0.6), HIT_B, -5.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(61, 0.05, 1.2, 92)], tail=0.7), HIT_B, -8.5)
    export_master_and_mp3("sfx_boss_purify_b", ak.master(ak.fade(bright_rev(mix, SR), 0.008, 0.36)), bitrate="112k")

    HIT_C = 0.90
    mix = ak.timeline(HIT_C + 2.8)
    raw_g2 = ak.render(inst["gong2"], [(62, 0.0, 1.5, 104)], tail=1.2)
    rev_g2 = ak.reverse(raw_g2)[:, -int(0.86 * SR):]
    ak.place(mix, ak.fade(rev_g2, fade_in=0.25), HIT_C - rev_g2.shape[1] / SR, -7.0)
    ak.place(mix, ak.sub_drop(seconds=1.1, f0=76, f1=38, glide=0.55, decay=0.45, drive=1.4), HIT_C, -5.0)
    dt_gliss = [(n, i * 0.05, 0.85, 98) for i, n in enumerate([50, 57, 62, 66, 69, 74, 78, 81, 84])]
    ak.place(mix, ak.render(inst["dan_tranh"], dt_gliss, tail=1.0), HIT_C + 0.02, -4.8)
    ak.place(mix, ak.render(inst["piano"], [(50, 0.0, 1.6, 98), (62, 0.0, 1.6, 96), (69, 0.04, 1.6, 96), (74, 0.08, 1.7, 100), (78, 0.12, 1.8, 102), (81, 0.18, 1.9, 104)], tail=1.0), HIT_C, -4.5)
    ak.place(mix, ak.render(inst["ocarina"], [(74, 0.12, 0.35, 86), (78, 0.45, 0.35, 90), (81, 0.78, 1.25, 96)], tail=0.8), HIT_C, -7.0)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.04, 1.5, 92)], tail=0.8), HIT_C, -8.5)
    export_master_and_mp3("sfx_boss_purify_c", ak.master(ak.fade(hall_rev(mix, SR), 0.01, 0.50)), bitrate="112k")


def main():
    print("Cleaning old single-variant audio files in public/audio/...")
    for old_mp3 in OUT_WEB_DIR.glob("*.mp3"):
        old_mp3.unlink()

    print("Loading verified SFZ studio instruments via sfizz...")
    inst = {
        "harp": ak.load(r"VSCO-2-CE-1.1.0\Harp.sfz"),
        "flute": ak.load(r"VSCO-2-CE-1.1.0\FluteSusVib.sfz"),
        "marimba": ak.load(r"VSCO-2-CE-1.1.0\Marimba.sfz"),
        "violin_pizz": ak.load(r"VSCO-2-CE-1.1.0\ViolinEnsPizz.sfz"),
        "cello_pizz": ak.load(r"VSCO-2-CE-1.1.0\CelloEnsPizz.sfz"),
        "dan_tranh": ak.load(r"VCSL-1.2.2-RC\Chordophones\Zithers\Dan Tranh - Normal.sfz"),
        "folk_harp": ak.load(r"VCSL-1.2.2-RC\Chordophones\Composite Chordophones\Folk Harp.sfz"),
        "piano": ak.load(r"VCSL-1.2.2-RC\Chordophones\Zithers\Grand Piano, Steinway B.sfz"),
        "ocarina": ak.load(r"VCSL-1.2.2-RC\Aerophones\Edge-blown Aerophones\Ocarina, Typical - SusVib.sfz"),
        "kalimba": ak.load(r"VCSL-1.2.2-RC\Idiophones\Plucked Idiophones\Kalimba, Kenya.sfz"),
        "vibe": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Vibraphone - Soft Mallets.sfz"),
        "xylo": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Xylophone - Medium Mallets.sfz"),
        "woodblock": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Woodblock.sfz"),
        "claves": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Claves.sfz"),
        "slit_drum": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Slit Drum.sfz"),
        "triangles": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Triangles.sfz"),
        "finger_cym": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Finger Cymbals.sfz"),
        "hand_bells": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Bells, Nepalese.sfz"),
        "hand_chimes": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Chimes.sfz"),
        "gong1": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Gong 1.sfz"),
        "gong2": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Gong 2.sfz"),
        "mark_trees": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Mark Trees.sfz"),
        "bell_tree": ak.load(r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Bell Tree - Stroke.sfz"),
        "frame_drum": ak.load(r"VCSL-1.2.2-RC\Membranophones\Struck Membranophones\Frame Drum.sfz"),
        "ocean_drum": ak.load(r"VCSL-1.2.2-RC\Membranophones\Other Membranophones\Ocean Drum.sfz"),
    }

    bgm_wavs = make_bgm_variants(inst)
    make_all_sfx_variants(inst)

    print("\n--- Loudness & Spectrogram Verification (3 BGM Styles) ---")
    for key, bpm in [("a", 100), ("b", 112), ("c", 84)]:
        print(f"\n[Check BGM {key.upper()}]")
        ak.check(bgm_wavs[key], bpm=bpm, png=str(MASTER_DIR / f"bgm_{key}_spec.png"))

    total_files = list(OUT_WEB_DIR.glob("*.mp3"))
    total_kb = sum(p.stat().st_size for p in total_files) / 1024
    print(f"\nDONE! Generated {len(total_files)} MP3 files ({total_kb:.1f} KB total) in {OUT_WEB_DIR}")


if __name__ == "__main__":
    main()
