"""
Offline studio audio generator for 《百鬼汤屋》 (Yokai Bathhouse)
Powered by sound-skills (sfizz + VSCO 2 CE + VCSL + Surge XT VST3 + pedalboard + FFmpeg).
Generates 5 distinct stylistic variations (A / B / C / D / E) for ALL 18 game audio categories
(1 seamless looping BGM + 17 SFX including 2F Izakaya cooking = 90 handcrafted MP3 assets):
  - Variant A: 温润和风 (Traditional acoustic Japanese bathhouse warmth)
  - Variant B: 清脆灵动 (Bright, snappy, playful indie/anime game feel)
  - Variant C: 梦幻治愈 (Lush, dreamy Ghibli / cinematic hall resonance)
  - Variant D: 复古像素 (Cozy voxel/pixel game Surge XT synth-craft)
  - Variant E: 奇幻空灵 (Mystical yokai shrine: wine glass, mbira, tubular bells, taiko & asian flute)
"""
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from pedalboard import Pedalboard, Reverb, HighpassFilter, LowpassFilter, Compressor

sys.path.insert(0, r"C:\Users\Administrator\.gemini\config\plugins\sound-skills\skills\procedural-audio\scripts")
import audio_kit as ak

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_WEB_DIR = REPO_ROOT / "public" / "audio"
MASTER_DIR = Path(r"C:\Users\Administrator\.gemini\antigravity\brain\0b5d75f1-53e3-44db-ab80-c5a0b786dd2f\scratch\audio_masters_v3")
FFMPEG = r"C:\Users\Administrator\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe"

OUT_WEB_DIR.mkdir(parents=True, exist_ok=True)
MASTER_DIR.mkdir(parents=True, exist_ok=True)

SR = ak.SR  # 48000 Hz


def bandpass(audio: np.ndarray, low_hz: float, high_hz: float, order: int = 3) -> np.ndarray:
    sos = butter(order, [low_hz, high_hz], btype="bandpass", fs=SR, output="sos")
    return np.vstack([sosfilt(sos, audio[0]), sosfilt(sos, audio[1])]).astype(np.float32)


def crackle_layer(seconds: float, density: float = 90.0, low_hz: float = 2200.0, high_hz: float = 9500.0, seed: int = 1) -> np.ndarray:
    """Organic frying/charcoal crackle impulses shaped through a crisp stereo bandpass."""
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    out = np.zeros((2, n), dtype=np.float32)
    count = max(8, int(seconds * density))
    for ch in range(2):
        pos = rng.integers(0, max(1, n - 400), size=count)
        amps = rng.uniform(0.25, 1.0, size=count) * rng.choice([-1.0, 1.0], size=count)
        for p, a in zip(pos, amps):
            decay_len = int(rng.integers(45, 220))
            t = np.arange(decay_len) / SR
            burst = rng.standard_normal(decay_len) * np.exp(-t / rng.uniform(0.001, 0.004))
            end = min(n, p + decay_len)
            out[ch, p:end] += (burst[: end - p] * a).astype(np.float32)
    shaped = bandpass(out, low_hz, high_hz, order=2)
    peak = float(np.max(np.abs(shaped)))
    return shaped / peak if peak > 1e-6 else shaped


def bubble_pop(f0: float = 240.0, f1: float = 680.0, dur: float = 0.14) -> np.ndarray:
    """Juicy rising pitch water/soup bubble pop."""
    return ak.sub_drop(seconds=dur, f0=f0, f1=f1, glide=dur * 0.65, decay=dur * 0.48, drive=1.15)


def export_master_and_mp3(name: str, audio: np.ndarray, bitrate: str = "96k", target_lufs: float | None = None):
    """Write 48kHz/24-bit master WAV and encode compact MP3 for lightweight web/mobile delivery."""
    peak = float(np.max(np.abs(audio)))
    if peak < 1e-5:
        raise RuntimeError(f"Generated silent clip: {name}")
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
    """Generate 5 genuinely distinct seamless BGM loops (A / B / C / D / E)."""
    print("\n=== Rendering 5 BGM Styles (A / B / C / D / E) ===")
    wavs = {}

    s_water = ak.render(inst["ocean_drum"], [(60, 0.0, 5.0, 68)], tail=1.2)

    # ------------------------------------------------------------------
    # BGM A: 古筝笛韵（温润和风） - 100 BPM D Yo Pentatonic (8 bars = 19.2s)
    # ------------------------------------------------------------------
    BPM = 100.0
    B = 60.0 / BPM
    BAR = 4 * B
    LOOP_A = 8 * BAR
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
    s_chime = ak.render(inst["mark_trees"], [(64, 0.0, 2.0, 74)], tail=1.8)

    bus_a = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=85.0),
        LowpassFilter(cutoff_frequency_hz=9200.0),
        Reverb(room_size=0.60, damping=0.58, wet_level=0.32, dry_level=0.80, width=0.9),
        Compressor(threshold_db=-16.0, ratio=2.0, attack_ms=20.0, release_ms=180.0),
    ])
    mel_a = ak.timeline(LOOP_A + TAIL)
    ak.place(mel_a, s_zither, 0.0, -7.8)
    ak.place(mel_a, s_mar, 0.0, -9.5)
    ak.place(mel_a, s_flute, 0.0, -6.2)
    ak.place(mel_a, s_chime, 7.2 * BAR, -16.0)
    mel_a = bus_a(mel_a, SR)

    raw_a = ak.timeline(LOOP_A + TAIL)
    ak.place(raw_a, mel_a, 0.0, 0.0)
    ak.place(raw_a, s_drum, 0.0, -13.0)
    ak.place(raw_a, s_wood, 0.0, -16.5)
    for t in np.arange(0.0, LOOP_A, 4.8):
        ak.place(raw_a, ak.fade(s_water, 0.8, 0.8), t, -24.0)
    wavs["a"], _ = export_master_and_mp3(
        "bgm_a", ak.master(wrap_seamless_loop(raw_a, LOOP_A), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )

    # ------------------------------------------------------------------
    # BGM B: 灵动卡林巴（活泼俏皮） - 112 BPM G Major Pentatonic (8 bars = 17.14s)
    # ------------------------------------------------------------------
    BPM_B = 112.0
    BB = 60.0 / BPM_B
    BAR_B = 4 * BB
    LOOP_B = 8 * BAR_B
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
        cello_notes.append((bass, t0, 0.55 * BB, 92))
        cello_notes.append((bass + 7, t0 + 1.5 * BB, 0.45 * BB, 78))
        cello_notes.append((bass, t0 + 2.0 * BB, 0.55 * BB, 88))
        cello_notes.append((bass + 12, t0 + 3.0 * BB, 0.45 * BB, 76))
        k_pat = [0, 2, 1, 3, 2, 0, 3, 1]
        for st, idx in enumerate(k_pat):
            note = min(84, max(59, chord[idx]))
            vel = 90 if st in (0, 3, 6) else 72
            kal_notes.append((note, t0 + st * 0.5 * BB, 0.45 * BB, vel))
        for beat in (1.0, 3.0):
            for cn in chord[:3]:
                vln_notes.append((cn, t0 + beat * BB, 0.3 * BB, 68))
        slit_notes.append((61, t0, 0.25, 76))
        slit_notes.append((60, t0 + 2.0 * BB, 0.22, 70))
        clave_notes.append((60, t0 + 1.0 * BB, 0.12, 62))
        clave_notes.append((61, t0 + 3.0 * BB, 0.12, 66))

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
        lh = [ch[0], ch[1], ch[2], ch[3], ch[4], ch[3], ch[2], ch[1]]
        for st, n in enumerate(lh):
            vel = 76 if st == 0 else 60 + (st % 2) * 6
            piano_notes.append((n, t0 + st * 0.5 * BC, 1.3 * BC, vel))
        vibe_notes.append((ch[2] + 12, t0, 2.2 * BC, 68))
        vibe_notes.append((ch[4] + 12, t0 + 2.0 * BC, 1.8 * BC, 62))
        if bar % 2 == 0:
            for j, hn in enumerate([ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[4] + 12]):
                fharp_notes.append((hn, t0 + (2.5 + j * 0.25) * BC, 1.2 * BC, 66))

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

    # ------------------------------------------------------------------
    # BGM D: 像素町屋（复古暖电音像素游戏风） - 108 BPM C Major Pentatonic (8 bars = 17.78s)
    # Uses probed Surge XT presets: Plucks/Koto, Plucks/Fun Key, Plucks/Cute 1 (-12), Percussion/Tuned Wood
    # ------------------------------------------------------------------
    BPM_D = 108.0
    BD = 60.0 / BPM_D
    BAR_D = 4 * BD
    LOOP_D = 8 * BAR_D
    TAIL_D = 2.4

    prog_d = [
        (48, [60, 64, 67, 72]),  # C
        (45, [57, 60, 64, 69]),  # Am
        (41, [57, 60, 65, 69]),  # F
        (43, [59, 62, 67, 71]),  # G
    ]
    skoto_notes, sfun_notes, scute_notes, stwood_notes, sbass_notes = [], [], [], [], []
    for bar in range(8):
        bass, ch = prog_d[bar % 4]
        t0 = bar * BAR_D
        # Cozy bouncy bass (cello pizz + marimba low hybrid for tight retro-cozy bottom)
        sbass_notes.append((bass, t0, 0.6 * BD, 92))
        sbass_notes.append((bass + 7, t0 + 1.5 * BD, 0.45 * BD, 78))
        sbass_notes.append((bass, t0 + 2.0 * BD, 0.6 * BD, 88))
        sbass_notes.append((bass + 12, t0 + 3.0 * BD, 0.45 * BD, 80))
        # Surge Plucks/Fun Key cozy chord bounce
        for beat in (0.5, 1.5, 2.5, 3.5):
            for cn in ch[:3]:
                sfun_notes.append((cn, t0 + beat * BD, 0.25 * BD, 74))
        # Surge Plucks/Koto arpeggio sparkle
        for st, idx in enumerate([0, 1, 2, 3, 2, 1, 3, 2]):
            skoto_notes.append((ch[idx], t0 + st * 0.5 * BD, 0.45 * BD, 78 if st % 2 == 0 else 64))
        # Crisp Surge Tuned Wood cozy beat
        stwood_notes.append((55, t0, 0.10, 88))
        stwood_notes.append((67, t0 + 1.0 * BD, 0.08, 72))
        stwood_notes.append((55, t0 + 2.0 * BD, 0.10, 84))
        stwood_notes.append((72, t0 + 3.0 * BD, 0.08, 78))

    # Cute 1 sounds +12 semitones (probed!) -> transpose -12 for sweet C5..G5 lead!
    lead_d = [
        (72, 0.0, 0.75, 92), (74, 0.75, 0.75, 88), (76, 1.5, 1.0, 96), (79, 2.5, 1.0, 94),
        (76, 4.0, 1.0, 90), (74, 5.0, 0.75, 86), (72, 5.75, 1.75, 92),
        (69, 8.0, 1.0, 88), (72, 9.0, 0.75, 88), (74, 9.75, 1.25, 92), (76, 11.0, 0.75, 90),
        (79, 12.0, 3.0, 94),
        (81, 16.0, 1.0, 94), (79, 17.0, 0.75, 90), (76, 17.75, 1.25, 92), (74, 19.0, 0.75, 88),
        (72, 20.0, 1.5, 92), (74, 21.5, 0.5, 86), (76, 22.0, 1.5, 92),
        (79, 24.0, 1.0, 94), (76, 25.0, 1.0, 90), (74, 26.0, 1.0, 88), (76, 27.0, 0.75, 90),
        (72, 28.0, 3.2, 94),
    ]
    for n, b, d, v in lead_d:
        scute_notes.append((n - 12, b * BD, d * BD, v))

    s_skoto = ak.render(inst["surge_koto"], skoto_notes, tail=TAIL_D)
    s_sfun = ak.render(inst["surge_fun"], sfun_notes, tail=TAIL_D)
    s_scute = ak.render(inst["surge_cute"], scute_notes, tail=TAIL_D)
    s_stwood = ak.render(inst["surge_twood"], stwood_notes, tail=0.6)
    s_sbass = ak.render(inst["marimba"], sbass_notes, tail=1.5)

    bus_d = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=70.0),
        LowpassFilter(cutoff_frequency_hz=11500.0),
        Reverb(room_size=0.36, damping=0.50, wet_level=0.20, dry_level=0.88, width=0.85),
        Compressor(threshold_db=-15.0, ratio=2.2, attack_ms=14.0, release_ms=140.0),
    ])
    raw_d = ak.timeline(LOOP_D + TAIL_D)
    ak.place(raw_d, s_scute, 0.0, -5.8)
    ak.place(raw_d, s_skoto, 0.0, -9.5)
    ak.place(raw_d, s_sfun, 0.0, -10.0)
    ak.place(raw_d, s_sbass, 0.0, -7.2)
    raw_d = bus_d(raw_d, SR)
    ak.place(raw_d, s_stwood, 0.0, -13.0)
    wavs["d"], _ = export_master_and_mp3(
        "bgm_d", ak.master(wrap_seamless_loop(raw_d, LOOP_D), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )

    # ------------------------------------------------------------------
    # BGM E: 百鬼夜游（神秘空灵妖界神社风） - 92 BPM A Minor Pentatonic (8 bars = 20.87s)
    # Uses Surge Asian Flute + Moon Flute + VCSL Mbira (46..74) + Bowed Vibe (57..77) + Timpani Taiko
    # ------------------------------------------------------------------
    BPM_E = 92.0
    BE = 60.0 / BPM_E
    BAR_E = 4 * BE
    LOOP_E = 8 * BAR_E
    TAIL_E = 3.2

    prog_e = [
        (45, [57, 60, 64, 69]),  # Am
        (41, [53, 57, 60, 65]),  # F
        (43, [55, 59, 62, 67]),  # G
        (45, [57, 62, 64, 69]),  # Asus4/Am
    ]
    mbira_notes, bpad_notes, timp_notes, bal_notes = [], [], [], []
    for bar in range(8):
        bass, ch = prog_e[bar % 4]
        t0 = bar * BAR_E
        # Hypnotic Mbira (mapped 46..74!) mystical ostinato
        for st, idx in enumerate([0, 2, 1, 3, 2, 0, 1, 3]):
            n = min(74, max(48, ch[idx]))
            mbira_notes.append((n, t0 + st * 0.5 * BE, 0.7 * BE, 82 if st in (0, 4) else 66))
        # Subtle Balafon accent on offbeats (60..91)
        bal_notes.append((ch[1] + 12, t0 + 1.5 * BE, 0.3 * BE, 66))
        bal_notes.append((ch[2] + 12, t0 + 3.5 * BE, 0.3 * BE, 62))
        # Ethereal Bowed Vibraphone halo (57..77)
        bpad_notes.append((min(76, max(57, ch[0] + 12)), t0, 3.6 * BE, 64))
        # Soft Taiko-style Timpani pulse (41..50)
        timp_notes.append((min(50, max(41, bass)), t0, 0.5 * BE, 78))
        if bar % 2 == 1:
            timp_notes.append((min(50, max(41, bass)), t0 + 2.5 * BE, 0.35 * BE, 62))
            timp_notes.append((min(50, max(41, bass)), t0 + 3.0 * BE, 0.40 * BE, 68))

    # Surge Winds/Asian Flute (exact pitch, zero drift!) ghostly enchanting melody in A minor pentatonic
    aflu_mel_e = [
        (69, 0.0, 1.5, 84), (72, 1.5, 0.5, 78), (74, 2.0, 2.0, 88),
        (76, 4.0, 1.5, 90), (74, 5.5, 0.5, 82), (72, 6.0, 2.0, 84),
        (69, 8.0, 1.0, 80), (67, 9.0, 1.0, 78), (69, 10.0, 2.0, 84),
        (71, 12.0, 3.0, 82),
        (72, 16.0, 1.5, 88), (74, 17.5, 0.5, 82), (76, 18.0, 2.0, 92),
        (79, 20.0, 1.5, 90), (76, 21.5, 0.5, 84), (74, 22.0, 2.0, 86),
        (72, 24.0, 1.0, 82), (69, 25.0, 1.0, 80), (74, 26.0, 1.5, 86), (72, 27.5, 0.5, 78),
        (69, 28.0, 3.4, 86),
    ]
    s_mbira = ak.render(inst["mbira"], mbira_notes, tail=TAIL_E)
    s_bal = ak.render(inst["balafon"], bal_notes, tail=1.5)
    s_bpad = ak.render(inst["bowed_vibe"], bpad_notes, tail=TAIL_E)
    s_aflu = ak.render(inst["surge_asian_flute"], [(n, b * BE, d * BE, v) for n, b, d, v in aflu_mel_e], tail=TAIL_E)
    s_timp = ak.render(inst["timpani"], timp_notes, tail=1.8)
    s_wine = ak.render(inst["wine_glass"], [(76, 0.0, 3.0, 65), (81, 4.0 * BAR_E, 3.0, 68)], tail=2.5)

    bus_e = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=70.0),
        LowpassFilter(cutoff_frequency_hz=9400.0),
        Reverb(room_size=0.76, damping=0.50, wet_level=0.40, dry_level=0.74, width=0.95),
        Compressor(threshold_db=-16.0, ratio=2.0, attack_ms=22.0, release_ms=190.0),
    ])
    mel_e = ak.timeline(LOOP_E + TAIL_E)
    ak.place(mel_e, s_aflu, 0.0, -6.2)
    ak.place(mel_e, s_mbira, 0.0, -7.8)
    ak.place(mel_e, s_bal, 0.0, -11.5)
    ak.place(mel_e, s_bpad, 0.0, -13.0)
    ak.place(mel_e, s_wine, 0.0, -17.0)
    mel_e = bus_e(mel_e, SR)

    raw_e = ak.timeline(LOOP_E + TAIL_E)
    ak.place(raw_e, mel_e, 0.0, 0.0)
    ak.place(raw_e, s_timp, 0.0, -11.5)
    for t in np.arange(0.0, LOOP_E, 4.8):
        ak.place(raw_e, ak.fade(s_water, 0.9, 0.9), t, -23.5)

    wavs["e"], _ = export_master_and_mp3(
        "bgm_e", ak.master(wrap_seamless_loop(raw_e, LOOP_E), peak_db=-1.2, limiter_drive_db=1.5),
        bitrate="112k", target_lufs=-16.5
    )

    return wavs


def make_all_sfx_variants(inst):
    """Generate 5 genuinely distinct variations (a / b / c / d / e) for ALL 17 SFX categories = 85 MP3s."""
    print("\n=== Rendering 17 SFX Categories x 5 Variants = 85 MP3s ===")
    soft_rev = Pedalboard([Reverb(room_size=0.40, damping=0.60, wet_level=0.22, dry_level=0.88)])
    bright_rev = Pedalboard([Reverb(room_size=0.32, damping=0.45, wet_level=0.18, dry_level=0.92)])
    hall_rev = Pedalboard([Reverb(room_size=0.72, damping=0.48, wet_level=0.38, dry_level=0.80)])
    shrine_rev = Pedalboard([Reverb(room_size=0.82, damping=0.42, wet_level=0.44, dry_level=0.76, width=0.95)])

    def xylo(note):
        # Probed: VCSL Xylophone sounds +12 semitones above MIDI note!
        return max(55, min(97, note - 12))

    # ================================================================
    # 1. STEP (A wooden geta / B crisp bamboo / C tatami / D retro pixel / E cajon+balafon)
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

    mix = ak.timeline(0.22)
    ak.place(mix, ak.render(inst["surge_twood"], [(56, 0.0, 0.08, 86)], tail=0.12), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_wblock"], [(52, 0.004, 0.08, 72)], tail=0.12), 0.0, -9.5)
    mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=3200.0), HighpassFilter(cutoff_frequency_hz=110.0)])(mix, SR)
    export_master_and_mp3("sfx_step_d", ak.master(ak.fade(mix, 0.002, 0.05)))

    mix = ak.timeline(0.26)
    ak.place(mix, ak.render(inst["cajon"], [(61, 0.0, 0.12, 76)], tail=0.18), 0.0, -4.5)
    ak.place(mix, ak.render(inst["balafon"], [(62, 0.004, 0.09, 58)], tail=0.14), 0.0, -11.5)
    mix = Pedalboard([LowpassFilter(cutoff_frequency_hz=1900.0), HighpassFilter(cutoff_frequency_hz=75.0)])(mix, SR)
    export_master_and_mp3("sfx_step_e", ak.master(ak.fade(mix, 0.002, 0.06)))

    # ================================================================
    # 2. PICKUP (A wood+marimba / B claves+kalimba / C dan tranh / D retro cute / E balafon+mbira)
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

    mix = ak.timeline(0.36)
    ak.place(mix, ak.render(inst["surge_twood"], [(67, 0.0, 0.08, 86)], tail=0.14), 0.0, -6.5)
    ak.place(mix, ak.render(inst["surge_cute"], [(60, 0.02, 0.14, 92), (67, 0.08, 0.18, 98)], tail=0.22), 0.0, -4.5)
    export_master_and_mp3("sfx_pickup_d", ak.master(ak.fade(bright_rev(mix, SR), 0.002, 0.07)))

    mix = ak.timeline(0.46)
    ak.place(mix, ak.render(inst["balafon"], [(69, 0.0, 0.12, 86)], tail=0.18), 0.0, -5.5)
    ak.place(mix, ak.render(inst["mbira"], [(64, 0.02, 0.24, 92), (69, 0.08, 0.28, 96), (74, 0.14, 0.30, 98)], tail=0.3), 0.0, -4.5)
    export_master_and_mp3("sfx_pickup_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.002, 0.10)))

    # ================================================================
    # 3. SPLASH (A spring / B bubble pop / C deep hall / D synth droplet / E mystical glass spring)
    # ================================================================
    mix = ak.timeline(1.05)
    ak.place(mix, ak.fade(ak.noise_sweep(0.42, f0=1800, f1=420, width_oct=1.3, curve=0.6, seed=11), 0.01, 0.18), 0.0, -4.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.36, f0=360, f1=2200, width_oct=0.9, curve=1.4, seed=22), 0.02, 0.14), 0.06, -7.5)
    ak.place(mix, ak.render(inst["ocean_drum"], [(60, 0.0, 0.65, 95)], tail=0.4), 0.02, -9.0)
    ak.place(mix, ak.render(inst["hand_chimes"], [(74, 0.08, 0.45, 76), (81, 0.18, 0.55, 82)], tail=0.45), 0.0, -10.5)
    export_master_and_mp3("sfx_splash_a", ak.master(ak.fade(soft_rev(mix, SR), 0.005, 0.18)))

    mix = ak.timeline(0.85)
    ak.place(mix, bubble_pop(190.0, 540.0, 0.18), 0.0, -4.5)
    ak.place(mix, bubble_pop(290.0, 780.0, 0.16), 0.11, -5.5)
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

    mix = ak.timeline(0.95)
    ak.place(mix, bubble_pop(220.0, 680.0, 0.15), 0.0, -5.0)
    ak.place(mix, bubble_pop(360.0, 1050.0, 0.14), 0.09, -5.8)
    ak.place(mix, ak.fade(ak.noise_sweep(0.32, f0=3200, f1=750, width_oct=1.0, curve=0.6, seed=25), 0.01, 0.14), 0.02, -8.0)
    ak.place(mix, ak.render(inst["surge_glass"], [(74, 0.06, 0.45, 92), (81, 0.15, 0.55, 96)], tail=0.45), 0.0, -5.5)
    export_master_and_mp3("sfx_splash_d", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.18)))

    mix = ak.timeline(1.30)
    ak.place(mix, ak.render(inst["ocean_drum"], [(60, 0.0, 0.85, 102)], tail=0.5), 0.0, -5.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.45, f0=1500, f1=380, width_oct=1.3, curve=0.6, seed=27), 0.01, 0.22), 0.0, -6.5)
    ak.place(mix, ak.render(inst["wine_glass"], [(76, 0.06, 0.85, 86), (81, 0.18, 0.90, 90)], tail=0.6), 0.0, -7.0)
    ak.place(mix, ak.render(inst["mbira"], [(69, 0.10, 0.45, 86), (74, 0.20, 0.50, 92)], tail=0.45), 0.0, -7.5)
    export_master_and_mp3("sfx_splash_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.005, 0.25)))

    # ================================================================
    # 4. SCRUB (A bamboo / B sponge bubbles / C towel / D cabasa+shaker / E guiro+splash)
    # ================================================================
    mix = ak.timeline(0.36)
    ak.place(mix, ak.fade(ak.noise_sweep(0.14, f0=1200, f1=4200, width_oct=0.85, curve=0.9, seed=31), 0.01, 0.04), 0.0, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.15, f0=3800, f1=1400, width_oct=0.85, curve=0.7, seed=32), 0.01, 0.05), 0.15, -5.5)
    export_master_and_mp3("sfx_scrub_a", ak.master(ak.fade(mix, 0.004, 0.05)))

    mix = ak.timeline(0.34)
    ak.place(mix, ak.fade(ak.noise_sweep(0.12, f0=1800, f1=5200, width_oct=0.75, curve=0.8, seed=33), 0.01, 0.04), 0.0, -6.5)
    ak.place(mix, bubble_pop(320.0, 980.0, 0.11), 0.06, -6.0)
    ak.place(mix, bubble_pop(420.0, 1220.0, 0.10), 0.16, -6.5)
    ak.place(mix, ak.render(inst["xylo"], [(xylo(86), 0.18, 0.08, 66)], tail=0.12), 0.0, -11.5)
    export_master_and_mp3("sfx_scrub_b", ak.master(ak.fade(mix, 0.003, 0.05)))

    mix = ak.timeline(0.40)
    ak.place(mix, ak.fade(ak.noise_sweep(0.17, f0=650, f1=2100, width_oct=1.05, curve=0.7, seed=35), 0.015, 0.06), 0.0, -5.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.17, f0=1900, f1=720, width_oct=1.05, curve=0.6, seed=36), 0.015, 0.06), 0.17, -5.8)
    ak.place(mix, ak.render(inst["ocean_drum"], [(61, 0.0, 0.30, 74)], tail=0.15), 0.0, -11.0)
    export_master_and_mp3("sfx_scrub_c", ak.master(ak.fade(mix, 0.005, 0.06)))

    mix = ak.timeline(0.36)
    ak.place(mix, ak.render(inst["cabasa"], [(61, 0.0, 0.16, 98), (60, 0.16, 0.14, 90)], tail=0.15), 0.0, -4.5)
    ak.place(mix, ak.render(inst["shaker"], [(64, 0.04, 0.22, 86)], tail=0.12), 0.0, -8.5)
    export_master_and_mp3("sfx_scrub_d", ak.master(ak.fade(mix, 0.003, 0.06)))

    mix = ak.timeline(0.38)
    ak.place(mix, ak.render(inst["guiro"], [(60, 0.0, 0.28, 92)], tail=0.16), 0.0, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.24, f0=1400, f1=3400, width_oct=0.9, curve=0.7, seed=39), 0.01, 0.08), 0.05, -9.5)
    export_master_and_mp3("sfx_scrub_e", ak.master(ak.fade(mix, 0.004, 0.06)))

    # ================================================================
    # 5. CLEAN (A chimes+mark trees / B xylo+tri / C piano+vibe / D synth glass+bell / E tubular+bowed vibe)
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

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["surge_glass"], [(72, 0.0, 0.35, 92), (76, 0.07, 0.35, 94), (79, 0.14, 0.45, 98), (84, 0.21, 0.65, 104)], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_fake_bell"], [(67, 0.14, 0.4, 88), (72, 0.21, 0.55, 94)], tail=0.45), 0.0, -7.5)
    export_master_and_mp3("sfx_clean_d", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.20)))

    mix = ak.timeline(1.50)
    ak.place(mix, ak.render(inst["tubular"], [(62, 0.0, 0.9, 86), (69, 0.14, 1.0, 92)], tail=0.7), 0.0, -5.5)
    ak.place(mix, ak.render(inst["bowed_vibe"], [(69, 0.04, 0.9, 80), (74, 0.14, 1.0, 86)], tail=0.7), 0.0, -8.5)
    ak.place(mix, ak.render(inst["mark_trees"], [(60, 0.10, 0.9, 86)], tail=0.6), 0.0, -9.5)
    export_master_and_mp3("sfx_clean_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.005, 0.28)))

    # ================================================================
    # 6. COAL (A warm roar / B wood crackle / C hearth boom / D bellows whoosh / E timpani flame)
    # ================================================================
    mix = ak.timeline(0.95)
    ak.place(mix, ak.fade(ak.noise_sweep(0.55, f0=220, f1=1100, width_oct=1.2, curve=0.7, seed=41), 0.02, 0.25), 0.02, -4.5)
    ak.place(mix, ak.fade(crackle_layer(0.55, density=85, seed=42), 0.02, 0.20), 0.08, -9.0)
    ak.place(mix, ak.sub_drop(seconds=0.42, f0=115.0, f1=52.0, glide=0.25, decay=0.18, drive=1.3), 0.0, -6.5)
    export_master_and_mp3("sfx_coal_a", ak.master(ak.fade(mix, 0.004, 0.16)))

    mix = ak.timeline(0.85)
    ak.place(mix, ak.render(inst["woodblock"], [(60, 0.0, 0.10, 88), (61, 0.06, 0.10, 82)], tail=0.14), 0.0, -6.0)
    ak.place(mix, ak.render(inst["slit_drum"], [(61, 0.03, 0.14, 86)], tail=0.18), 0.0, -7.0)
    ak.place(mix, ak.fade(crackle_layer(0.65, density=140, low_hz=2600, high_hz=11000, seed=44), 0.01, 0.22), 0.06, -4.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.42, f0=650, f1=3400, width_oct=1.0, curve=0.9, seed=45), 0.01, 0.18), 0.08, -6.0)
    export_master_and_mp3("sfx_coal_b", ak.master(ak.fade(mix, 0.003, 0.14)))

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["frame_drum"], [(60, 0.0, 0.35, 106)], tail=0.4), 0.0, -4.5)
    ak.place(mix, ak.sub_drop(seconds=0.75, f0=135.0, f1=42.0, glide=0.40, decay=0.32, drive=1.5), 0.0, -4.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.80, f0=160, f1=880, width_oct=1.3, curve=0.6, seed=48), 0.04, 0.32), 0.04, -5.0)
    export_master_and_mp3("sfx_coal_c", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.22)))

    mix = ak.timeline(0.88)
    ak.place(mix, ak.sub_drop(seconds=0.32, f0=160.0, f1=55.0, glide=0.18, decay=0.14, drive=1.6), 0.0, -5.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.48, f0=380, f1=4200, width_oct=0.95, curve=1.2, seed=49), 0.01, 0.18), 0.03, -4.5)
    ak.place(mix, ak.fade(crackle_layer(0.50, density=120, seed=50), 0.01, 0.18), 0.10, -7.5)
    export_master_and_mp3("sfx_coal_d", ak.master(ak.fade(mix, 0.003, 0.15)))

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["timpani"], [(43, 0.0, 0.45, 102)], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.render(inst["cabasa"], [(61, 0.06, 0.45, 96)], tail=0.35), 0.0, -7.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.70, f0=190, f1=1450, width_oct=1.2, curve=0.8, seed=51), 0.02, 0.28), 0.05, -5.5)
    ak.place(mix, ak.fade(crackle_layer(0.65, density=110, seed=52), 0.02, 0.25), 0.10, -8.5)
    export_master_and_mp3("sfx_coal_e", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.22)))

    # ================================================================
    # 7. COIN (A Nepalese bells / B silver clink / C abacus+vibe / D retro coin / E agogo+anvil)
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

    mix = ak.timeline(0.65)
    # Classic retro arcade 2-tone coin ping (B5 -> E6 via probed Surge Fake Bell -12 + Cute 1 -12!)
    ak.place(mix, ak.render(inst["surge_fake_bell"], [(71, 0.0, 0.12, 96), (76, 0.075, 0.38, 102)], tail=0.35), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_cute"], [(71, 0.0, 0.10, 84), (76, 0.075, 0.25, 92)], tail=0.25), 0.0, -7.5)
    export_master_and_mp3("sfx_coin_d", ak.master(ak.fade(bright_rev(mix, SR), 0.002, 0.14)))

    mix = ak.timeline(0.78)
    ak.place(mix, ak.render(inst["agogo"], [(61, 0.0, 0.18, 90), (60, 0.07, 0.30, 96)], tail=0.35), 0.0, -5.0)
    ak.place(mix, ak.render(inst["anvil"], [(62, 0.06, 0.35, 84)], tail=0.4), 0.0, -9.5)
    ak.place(mix, ak.render(inst["mbira"], [(74, 0.08, 0.35, 86)], tail=0.35), 0.0, -8.0)
    export_master_and_mp3("sfx_coin_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.002, 0.16)))

    # ================================================================
    # 8. COIN_BIG (A harp gliss / B kalimba+xylo / C dan tranh+piano / D retro jackpot / E sleigh+tubular)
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
    ak.place(mix, ak.render(inst["dan_tranh_gliss"], [(64, 0.0, 0.95, 102)], tail=0.7), 0.0, -5.0)
    ak.place(mix, ak.render(inst["piano"], [(62, 0.12, 0.9, 92), (69, 0.18, 0.9, 92), (74, 0.24, 1.0, 96), (81, 0.30, 1.1, 100)], tail=0.75), 0.0, -5.5)
    ak.place(mix, ak.render(inst["bell_tree"], [(61, 0.08, 1.1, 88)], tail=0.65), 0.0, -9.5)
    ak.place(mix, ak.render(inst["hand_bells"], [(62, 0.28, 0.7, 98)], tail=0.6), 0.0, -6.5)
    export_master_and_mp3("sfx_coin_big_c", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.30)))

    mix = ak.timeline(1.40)
    retro_run = [(n, i * 0.055, 0.28, 96) for i, n in enumerate([60, 64, 67, 72, 76, 79, 84])]
    ak.place(mix, ak.render(inst["surge_fake_bell"], [(n - 12, t, d, v) for n, t, d, v in retro_run], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_cute"], [(n - 12, t + 0.02, d, v - 6) for n, t, d, v in retro_run], tail=0.5), 0.0, -6.5)
    ak.place(mix, ak.render(inst["surge_glass"], [(79, 0.32, 0.65, 96), (84, 0.38, 0.75, 102)], tail=0.6), 0.0, -6.5)
    export_master_and_mp3("sfx_coin_big_d", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.24)))

    mix = ak.timeline(1.70)
    ak.place(mix, ak.render(inst["sleigh_bells"], [(61, 0.0, 0.85, 94), (62, 0.32, 0.65, 102)], tail=0.6), 0.0, -6.5)
    mb_run = [(n, i * 0.055, 0.45, 94) for i, n in enumerate([57, 60, 62, 64, 67, 69, 72, 74])]
    ak.place(mix, ak.render(inst["mbira"], mb_run, tail=0.6), 0.0, -4.5)
    ak.place(mix, ak.render(inst["tubular"], [(69, 0.26, 0.95, 96), (74, 0.38, 1.05, 100)], tail=0.7), 0.0, -5.5)
    export_master_and_mp3("sfx_coin_big_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.004, 0.30)))

    # ================================================================
    # 9. CATCH_FAKE (A kabuki wood / B pizz+claves / C gavel+zither / D slapstick+synth / E slapstick+taiko)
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

    mix = ak.timeline(0.95)
    ak.place(mix, ak.render(inst["slapstick"], [(60, 0.0, 0.12, 112)], tail=0.18), 0.0, -3.5)
    ak.place(mix, ak.render(inst["surge_fun"], [(67, 0.10, 0.14, 100), (74, 0.18, 0.14, 106), (79, 0.26, 0.35, 112)], tail=0.4), 0.0, -4.0)
    ak.place(mix, ak.render(inst["surge_fake_bell"], [(67, 0.26, 0.45, 96)], tail=0.4), 0.0, -6.5)
    export_master_and_mp3("sfx_catch_fake_d", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.16)))

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["slapstick"], [(60, 0.0, 0.10, 110), (60, 0.11, 0.10, 118)], tail=0.2), 0.0, -3.5)
    ak.place(mix, ak.render(inst["timpani"], [(45, 0.11, 0.45, 108)], tail=0.45), 0.0, -5.0)
    ak.place(mix, ak.render(inst["balafon"], [(72, 0.18, 0.14, 98), (76, 0.25, 0.16, 104), (81, 0.32, 0.25, 110)], tail=0.35), 0.0, -4.5)
    export_master_and_mp3("sfx_catch_fake_e", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.20)))

    # ================================================================
    # 10. GONG (A temple gong / B kagura drums / C deep double gong / D synth gong / E taiko+cymbal+tubular)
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

    mix = ak.timeline(2.6)
    ak.place(mix, ak.render(inst["surge_gong"], [(60, 0.0, 1.8, 114)], tail=1.1), 0.0, -3.0)
    ak.place(mix, ak.render(inst["surge_smooth_bell"], [(50, 0.02, 1.4, 96)], tail=0.9), 0.0, -7.0)
    ak.place(mix, ak.sub_drop(seconds=1.2, f0=82.0, f1=38.0, glide=0.70, decay=0.45, drive=1.5), 0.0, -6.5)
    export_master_and_mp3("sfx_gong_d", ak.master(ak.fade(hall_rev(mix, SR), 0.004, 0.48)), bitrate="112k")

    mix = ak.timeline(3.0)
    ak.place(mix, ak.render(inst["timpani"], [(45, 0.0, 0.14, 95), (43, 0.16, 0.14, 102), (41, 0.32, 0.85, 120)], tail=0.8), 0.0, -3.5)
    ak.place(mix, ak.render(inst["sus_cym"], [(68, 0.32, 1.8, 106)], tail=1.2), 0.0, -6.0)
    ak.place(mix, ak.render(inst["tubular"], [(62, 0.32, 1.9, 106), (69, 0.36, 1.9, 98)], tail=1.2), 0.0, -5.0)
    export_master_and_mp3("sfx_gong_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.005, 0.52)), bitrate="112k")

    # ================================================================
    # 11. BELL_START (A bells+harp / B wind-chime+kalimba / C koto+piano / D retro bell / E shrine flute+tubular)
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
    ak.place(mix, ak.render(inst["dan_tranh_gliss"], [(64, 0.0, 1.1, 98)], tail=0.8), 0.0, -4.8)
    ak.place(mix, ak.render(inst["piano"], [(62, 0.18, 1.1, 88), (69, 0.28, 1.1, 90), (74, 0.38, 1.2, 94)], tail=0.8), 0.0, -6.0)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.15, 1.3, 86)], tail=0.7), 0.0, -10.0)
    export_master_and_mp3("sfx_bell_start_c", ak.master(ak.fade(hall_rev(mix, SR), 0.005, 0.38)))

    mix = ak.timeline(1.85)
    ak.place(mix, ak.render(inst["surge_smooth_bell"], [(60, 0.0, 0.65, 90), (67, 0.12, 0.65, 92), (72, 0.24, 0.85, 96), (76, 0.36, 1.0, 100)], tail=0.7), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_koto"], [(60, 0.05, 0.45, 86), (64, 0.15, 0.45, 88), (67, 0.25, 0.55, 92), (72, 0.35, 0.75, 96)], tail=0.6), 0.0, -6.5)
    export_master_and_mp3("sfx_bell_start_d", ak.master(ak.fade(bright_rev(mix, SR), 0.004, 0.32)))

    mix = ak.timeline(2.2)
    ak.place(mix, ak.render(inst["sleigh_bells"], [(60, 0.0, 0.55, 88), (62, 0.22, 0.65, 94)], tail=0.5), 0.0, -8.5)
    ak.place(mix, ak.render(inst["tubular"], [(62, 0.04, 1.1, 90), (69, 0.22, 1.2, 96), (74, 0.40, 1.3, 100)], tail=0.8), 0.0, -5.0)
    ak.place(mix, ak.render(inst["surge_asian_flute"], [(74, 0.14, 0.26, 84), (76, 0.38, 0.26, 88), (81, 0.62, 0.95, 94)], tail=0.7), 0.0, -6.0)
    export_master_and_mp3("sfx_bell_start_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.005, 0.40)))

    # ================================================================
    # 12. TEA_PERFECT (A chimes+harp / B kalimba+xylo / C vibe+piano / D synth chime / E wine glass+mbira)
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

    mix = ak.timeline(1.15)
    ak.place(mix, ak.render(inst["surge_smooth_bell"], [(72, 0.0, 0.35, 94), (76, 0.07, 0.35, 98), (79, 0.14, 0.45, 102), (84, 0.21, 0.65, 108)], tail=0.5), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_glass"], [(79, 0.14, 0.55, 92), (84, 0.21, 0.70, 98)], tail=0.5), 0.0, -6.5)
    export_master_and_mp3("sfx_tea_perfect_d", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.20)))

    mix = ak.timeline(1.45)
    ak.place(mix, ak.render(inst["wine_glass"], [(76, 0.0, 0.8, 86), (81, 0.12, 0.95, 94), (86, 0.24, 1.0, 98)], tail=0.6), 0.0, -5.5)
    ak.place(mix, ak.render(inst["mbira"], [(69, 0.0, 0.4, 92), (72, 0.07, 0.4, 94), (74, 0.14, 0.55, 100)], tail=0.45), 0.0, -5.0)
    ak.place(mix, ak.render(inst["psaltery"], [(74, 0.06, 0.5, 88), (81, 0.16, 0.6, 94), (86, 0.24, 0.7, 98)], tail=0.5), 0.0, -7.5)
    export_master_and_mp3("sfx_tea_perfect_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.004, 0.26)))

    # ================================================================
    # 13. TEA_MISS (A soft drum+marimba / B slit+pizz / C wood+cello / D retro miss / E cajon+darbuka+timp)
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

    mix = ak.timeline(0.54)
    ak.place(mix, ak.render(inst["surge_fun"], [(55, 0.0, 0.14, 94), (49, 0.13, 0.24, 90)], tail=0.22), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_twood"], [(52, 0.0, 0.10, 86), (47, 0.13, 0.12, 82)], tail=0.16), 0.0, -7.5)
    export_master_and_mp3("sfx_tea_miss_d", ak.master(ak.fade(mix, 0.003, 0.10)))

    mix = ak.timeline(0.62)
    ak.place(mix, ak.render(inst["cajon"], [(60, 0.0, 0.18, 96)], tail=0.22), 0.0, -5.0)
    ak.place(mix, ak.render(inst["darbuka"], [(61, 0.08, 0.16, 88)], tail=0.20), 0.0, -7.0)
    ak.place(mix, ak.render(inst["timpani"], [(43, 0.14, 0.32, 92)], tail=0.30), 0.0, -5.5)
    export_master_and_mp3("sfx_tea_miss_e", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.14)))

    # ================================================================
    # 14. BOSS_PURIFY (A reverse gong+harp / B festival / C Ghibli / D retro triumph / E dragon awakening)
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
    ak.place(mix, ak.render(inst["dan_tranh_gliss"], [(65, 0.0, 1.3, 102)], tail=0.9), HIT_C + 0.02, -4.8)
    ak.place(mix, ak.render(inst["piano"], [(50, 0.0, 1.6, 98), (62, 0.0, 1.6, 96), (69, 0.04, 1.6, 96), (74, 0.08, 1.7, 100), (78, 0.12, 1.8, 102), (81, 0.18, 1.9, 104)], tail=1.0), HIT_C, -4.5)
    ak.place(mix, ak.render(inst["ocarina"], [(74, 0.12, 0.35, 86), (78, 0.45, 0.35, 90), (81, 0.78, 1.25, 96)], tail=0.8), HIT_C, -7.0)
    ak.place(mix, ak.render(inst["bell_tree"], [(60, 0.04, 1.5, 92)], tail=0.8), HIT_C, -8.5)
    export_master_and_mp3("sfx_boss_purify_c", ak.master(ak.fade(hall_rev(mix, SR), 0.01, 0.50)), bitrate="112k")

    HIT_D = 0.70
    mix = ak.timeline(HIT_D + 2.4)
    ak.place(mix, ak.noise_sweep(HIT_D, f0=420, f1=9000, curve=2.2, seed=81), 0.0, -9.5)
    riser_notes = [(n - 12, i * 0.085, 0.12, 76 + i * 5) for i, n in enumerate([60, 62, 64, 67, 69, 71, 72])]
    ak.place(mix, ak.render(inst["surge_cute"], riser_notes, tail=0.4), 0.0, -7.5)
    ak.place(mix, ak.sub_drop(seconds=0.85, f0=92, f1=44, glide=0.45, decay=0.35, drive=1.5), HIT_D, -5.0)
    ak.place(mix, ak.render(inst["surge_gong"], [(60, 0.0, 1.2, 102)], tail=0.8), HIT_D, -8.0)
    fanfare_d = [(60, 0.0, 0.25, 96), (64, 0.12, 0.25, 98), (67, 0.24, 0.28, 100), (72, 0.36, 0.95, 108), (76, 0.44, 1.05, 106), (79, 0.52, 1.15, 110)]
    ak.place(mix, ak.render(inst["surge_smooth_bell"], fanfare_d, tail=0.9), HIT_D, -4.5)
    ak.place(mix, ak.render(inst["surge_glass"], [(72, 0.10, 0.9, 92), (79, 0.24, 1.0, 96), (84, 0.38, 1.2, 102)], tail=0.8), HIT_D, -5.5)
    export_master_and_mp3("sfx_boss_purify_d", ak.master(ak.fade(bright_rev(mix, SR), 0.008, 0.42)), bitrate="112k")

    HIT_E = 0.95
    mix = ak.timeline(HIT_E + 2.8)
    raw_cym = ak.render(inst["sus_cym"], [(68, 0.0, 1.4, 104)], tail=1.0)
    rev_cym = ak.reverse(raw_cym)[:, -int(0.90 * SR):]
    ak.place(mix, ak.fade(rev_cym, fade_in=0.25), HIT_E - rev_cym.shape[1] / SR, -6.5)
    ak.place(mix, ak.render(inst["timpani"], [(45, 0.0, 0.7, 118), (41, 0.18, 0.9, 114)], tail=0.9), HIT_E, -4.5)
    ak.place(mix, ak.render(inst["sus_cym"], [(68, 0.0, 1.8, 108)], tail=1.2), HIT_E, -7.5)
    ak.place(mix, ak.render(inst["tubular"], [(62, 0.0, 1.4, 102), (69, 0.16, 1.5, 106), (74, 0.32, 1.7, 110)], tail=1.0), HIT_E, -4.5)
    ak.place(mix, ak.render(inst["surge_asian_flute"], [(74, 0.10, 0.32, 92), (79, 0.42, 0.32, 96), (81, 0.74, 1.35, 102)], tail=0.9), HIT_E, -5.5)
    ak.place(mix, ak.render(inst["sleigh_bells"], [(61, 0.08, 1.4, 92)], tail=0.8), HIT_E, -9.0)
    export_master_and_mp3("sfx_boss_purify_e", ak.master(ak.fade(shrine_rev(mix, SR), 0.01, 0.52)), bitrate="112k")

    # ================================================================
    # 15. NEW! SIZZLE (2F Charcoal Grill Sizzle & Flip: A charcoal / B tongs+crisp / C glaze / D retro / E cabasa+shaker)
    # ================================================================
    mix = ak.timeline(0.85)
    ak.place(mix, ak.fade(crackle_layer(0.75, density=165, low_hz=2800, high_hz=11500, seed=101), 0.01, 0.25), 0.0, -3.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.60, f0=3600, f1=6800, width_oct=1.0, curve=0.3, seed=102), 0.02, 0.24), 0.02, -7.5)
    export_master_and_mp3("sfx_sizzle_a", ak.master(ak.fade(mix, 0.004, 0.16)))

    mix = ak.timeline(0.78)
    ak.place(mix, ak.render(inst["anvil"], [(62, 0.0, 0.12, 72)], tail=0.18), 0.0, -10.0)
    ak.place(mix, ak.fade(crackle_layer(0.68, density=200, low_hz=3500, high_hz=12500, seed=103), 0.01, 0.22), 0.04, -3.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.45, f0=4200, f1=8800, width_oct=0.85, curve=0.5, seed=104), 0.01, 0.18), 0.05, -7.0)
    export_master_and_mp3("sfx_sizzle_b", ak.master(ak.fade(mix, 0.003, 0.14)))

    mix = ak.timeline(0.95)
    ak.place(mix, ak.fade(ak.noise_sweep(0.78, f0=1800, f1=4400, width_oct=1.25, curve=0.4, seed=105), 0.02, 0.30), 0.0, -5.0)
    ak.place(mix, ak.fade(crackle_layer(0.78, density=120, low_hz=2000, high_hz=8200, seed=106), 0.02, 0.28), 0.02, -5.5)
    ak.place(mix, bubble_pop(320.0, 820.0, 0.12), 0.14, -12.0)
    ak.place(mix, bubble_pop(410.0, 960.0, 0.11), 0.34, -13.0)
    export_master_and_mp3("sfx_sizzle_c", ak.master(ak.fade(soft_rev(mix, SR), 0.005, 0.18)))

    mix = ak.timeline(0.72)
    ak.place(mix, ak.fade(crackle_layer(0.60, density=140, low_hz=3200, high_hz=9600, seed=107), 0.01, 0.20), 0.0, -4.5)
    ak.place(mix, ak.render(inst["surge_twood"], [(74, 0.0, 0.06, 82), (79, 0.06, 0.06, 76)], tail=0.10), 0.0, -8.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.42, f0=2800, f1=6400, width_oct=0.75, curve=0.6, seed=108), 0.01, 0.16), 0.06, -6.5)
    export_master_and_mp3("sfx_sizzle_d", ak.master(ak.fade(mix, 0.003, 0.12)))

    mix = ak.timeline(0.88)
    ak.place(mix, ak.render(inst["cabasa"], [(61, 0.0, 0.38, 96)], tail=0.28), 0.0, -5.5)
    ak.place(mix, ak.render(inst["shaker"], [(60, 0.05, 0.45, 92)], tail=0.25), 0.0, -6.5)
    ak.place(mix, ak.fade(crackle_layer(0.72, density=175, low_hz=3000, high_hz=11800, seed=109), 0.01, 0.24), 0.02, -4.5)
    export_master_and_mp3("sfx_sizzle_e", ak.master(ak.fade(mix, 0.004, 0.16)))

    # ================================================================
    # 16. NEW! CHOP (2F Hinoki Sushi Knife Chop: A hinoki board / B crisp fast chop / C bamboo mat / D retro / E chef blade)
    # ================================================================
    mix = ak.timeline(0.28)
    ak.place(mix, ak.render(inst["woodblock"], [(61, 0.0, 0.09, 108)], tail=0.14), 0.0, -4.0)
    ak.place(mix, ak.render(inst["cajon"], [(62, 0.0, 0.10, 86)], tail=0.14), 0.0, -8.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.06, f0=4800, f1=1800, width_oct=0.8, curve=0.2, seed=111), 0.002, 0.02), 0.0, -11.5)
    export_master_and_mp3("sfx_chop_a", ak.master(ak.fade(mix, 0.001, 0.06)))

    mix = ak.timeline(0.24)
    ak.place(mix, ak.render(inst["claves"], [(61, 0.0, 0.08, 102)], tail=0.12), 0.0, -4.5)
    ak.place(mix, ak.render(inst["slapstick"], [(61, 0.004, 0.08, 86)], tail=0.12), 0.0, -7.5)
    export_master_and_mp3("sfx_chop_b", ak.master(ak.fade(mix, 0.001, 0.05)))

    mix = ak.timeline(0.32)
    ak.place(mix, ak.render(inst["slit_drum"], [(61, 0.0, 0.12, 96)], tail=0.16), 0.0, -4.5)
    ak.place(mix, ak.render(inst["guiro"], [(61, 0.02, 0.12, 82)], tail=0.14), 0.0, -8.5)
    export_master_and_mp3("sfx_chop_c", ak.master(ak.fade(soft_rev(mix, SR), 0.002, 0.07)))

    mix = ak.timeline(0.24)
    ak.place(mix, ak.render(inst["surge_wblock"], [(64, 0.0, 0.08, 104)], tail=0.12), 0.0, -4.0)
    ak.place(mix, ak.render(inst["surge_twood"], [(72, 0.005, 0.07, 88)], tail=0.10), 0.0, -7.5)
    export_master_and_mp3("sfx_chop_d", ak.master(ak.fade(mix, 0.001, 0.05)))

    mix = ak.timeline(0.28)
    ak.place(mix, ak.render(inst["balafon"], [(66, 0.0, 0.09, 104)], tail=0.14), 0.0, -4.5)
    ak.place(mix, ak.render(inst["anvil"], [(62, 0.0, 0.07, 68)], tail=0.12), 0.0, -11.5)
    ak.place(mix, ak.render(inst["woodblock"], [(60, 0.003, 0.09, 92)], tail=0.14), 0.0, -6.5)
    export_master_and_mp3("sfx_chop_e", ak.master(ak.fade(mix, 0.001, 0.06)))

    # ================================================================
    # 17. NEW! WOK (2F Boiling/Stir-Fry Pot Wok-Toss: A ladle+boil / B wok-hei fire / C warm broth / D retro / E chef wok)
    # ================================================================
    mix = ak.timeline(0.65)
    ak.place(mix, ak.render(inst["anvil"], [(60, 0.0, 0.14, 70)], tail=0.2), 0.0, -11.0)
    ak.place(mix, bubble_pop(200.0, 560.0, 0.15), 0.04, -5.5)
    ak.place(mix, bubble_pop(290.0, 760.0, 0.13), 0.17, -6.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.40, f0=900, f1=2800, width_oct=1.1, curve=0.6, seed=121), 0.02, 0.16), 0.02, -6.0)
    export_master_and_mp3("sfx_wok_a", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.12)))

    mix = ak.timeline(0.68)
    ak.place(mix, ak.render(inst["anvil"], [(61, 0.0, 0.16, 84)], tail=0.22), 0.0, -8.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.45, f0=520, f1=4800, width_oct=1.0, curve=1.1, seed=122), 0.01, 0.18), 0.03, -4.5)
    ak.place(mix, ak.fade(crackle_layer(0.50, density=145, low_hz=2600, high_hz=10500, seed=123), 0.01, 0.18), 0.06, -5.5)
    export_master_and_mp3("sfx_wok_b", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.12)))

    mix = ak.timeline(0.76)
    ak.place(mix, ak.render(inst["ocean_drum"], [(60, 0.0, 0.50, 96)], tail=0.25), 0.0, -5.5)
    ak.place(mix, bubble_pop(170.0, 440.0, 0.18), 0.06, -5.5)
    ak.place(mix, bubble_pop(240.0, 580.0, 0.16), 0.22, -6.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.46, f0=700, f1=1900, width_oct=1.2, curve=0.5, seed=124), 0.02, 0.20), 0.04, -7.5)
    export_master_and_mp3("sfx_wok_c", ak.master(ak.fade(soft_rev(mix, SR), 0.004, 0.15)))

    mix = ak.timeline(0.60)
    ak.place(mix, bubble_pop(260.0, 820.0, 0.14), 0.0, -5.0)
    ak.place(mix, bubble_pop(360.0, 1080.0, 0.12), 0.11, -5.5)
    ak.place(mix, ak.render(inst["surge_twood"], [(64, 0.02, 0.08, 86), (69, 0.12, 0.08, 90)], tail=0.14), 0.0, -7.5)
    ak.place(mix, ak.fade(ak.noise_sweep(0.32, f0=1400, f1=4600, width_oct=0.9, curve=0.9, seed=125), 0.01, 0.12), 0.06, -7.0)
    export_master_and_mp3("sfx_wok_d", ak.master(ak.fade(bright_rev(mix, SR), 0.003, 0.12)))

    mix = ak.timeline(0.72)
    ak.place(mix, ak.render(inst["anvil"], [(62, 0.0, 0.18, 88)], tail=0.24), 0.0, -8.0)
    ak.place(mix, ak.render(inst["cabasa"], [(61, 0.04, 0.34, 100)], tail=0.22), 0.0, -5.0)
    ak.place(mix, ak.fade(ak.noise_sweep(0.46, f0=360, f1=3200, width_oct=1.1, curve=1.0, seed=126), 0.02, 0.18), 0.04, -5.5)
    ak.place(mix, ak.render(inst["darbuka"], [(60, 0.0, 0.16, 86)], tail=0.18), 0.0, -8.5)
    export_master_and_mp3("sfx_wok_e", ak.master(ak.fade(soft_rev(mix, SR), 0.003, 0.14)))


class InstrumentPool:
    """Ultra-fast 2-plugin studio pool: 1 shared sfizz (hot-swaps .sfz in ~80ms) + 1 shared Surge XT (hot-swaps .fxp in ~5ms)."""

    def __init__(self, specs: dict[str, str]):
        import struct
        self.specs = specs
        self._sfizz_plugin = None
        self._sfizz_active_key = None
        self._sfizz_paths = {}
        self._surge_plugin = None
        self._surge_active_key = None
        self._surge_preset_paths = {}
        self._struct = struct

    def _resolve_sfz(self, spec: str) -> Path:
        if spec not in self._sfizz_paths:
            self._sfizz_paths[spec] = ak.lm._resolve_sound(spec, "sfz")
        return self._sfizz_paths[spec]

    def _resolve_surge_fxp(self, spec: str) -> Path:
        if spec in self._surge_preset_paths:
            return self._surge_preset_paths[spec]
        category, name = spec.split("/", 1)
        for p in ak.lm.find_sounds(name, "surge"):
            if p.stem.strip() == name and p.parent.name == category:
                self._surge_preset_paths[spec] = p
                return p
        raise LookupError(f"No Surge preset {spec!r}")

    def _load_sfizz(self, key: str, spec: str):
        if self._sfizz_plugin is None:
            self._sfizz_plugin = ak.load(spec)
            self._sfizz_active_key = key
            return self._sfizz_plugin
        if self._sfizz_active_key != key:
            path = self._resolve_sfz(spec)
            with ak._quiet():
                root, component = ak.lm._read_component(self._sfizz_plugin)
                old_size, = self._struct.unpack_from("<I", component, 8)
                encoded = str(path).encode("utf-8") + b"\0"
                component = (
                    component[:8]
                    + self._struct.pack("<I", len(encoded))
                    + encoded
                    + component[12 + old_size:]
                )
                ak.lm._write_component(self._sfizz_plugin, root, component)
                self._sfizz_plugin.reset()
            self._sfizz_active_key = key
        return self._sfizz_plugin

    def _load_surge(self, key: str, spec: str):
        if self._surge_plugin is None:
            with ak._quiet():
                self._surge_plugin = ak.lm.surge(None)
        if self._surge_active_key != key:
            path = self._resolve_surge_fxp(spec)
            data = path.read_bytes()
            size = self._struct.unpack_from(">I", data, 56)[0]
            if data[:4] != b"CcnK" or data[8:12] != b"FPCh" or data[60:64] != b"sub3" or size != len(data) - 60:
                raise ValueError(f"Unsupported Surge preset: {path}")
            with ak._quiet():
                root, _ = ak.lm._read_component(self._surge_plugin)
                ak.lm._write_component(self._surge_plugin, root, data[60:])
                self._surge_plugin.reset()
            self._surge_active_key = key
        return self._surge_plugin

    def __getitem__(self, key: str):
        spec = self.specs[key]
        if spec.endswith(".sfz"):
            return self._load_sfizz(key, spec)
        return self._load_surge(key, spec)


def main():
    sys.stdout.reconfigure(line_buffering=True)
    print("Cleaning old audio files in public/audio/...")
    for old_mp3 in OUT_WEB_DIR.glob("*.mp3"):
        old_mp3.unlink()

    print("Initializing ultra-fast 2-plugin (1 sfizz + 1 Surge XT) studio pool...")
    inst = InstrumentPool({
        # Classic SFZ acoustic set
        "harp": r"VSCO-2-CE-1.1.0\Harp.sfz",
        "flute": r"VSCO-2-CE-1.1.0\FluteSusVib.sfz",
        "marimba": r"VSCO-2-CE-1.1.0\Marimba.sfz",
        "violin_pizz": r"VSCO-2-CE-1.1.0\ViolinEnsPizz.sfz",
        "cello_pizz": r"VSCO-2-CE-1.1.0\CelloEnsPizz.sfz",
        "dan_tranh": r"VCSL-1.2.2-RC\Chordophones\Zithers\Dan Tranh - Normal.sfz",
        "dan_tranh_gliss": r"VCSL-1.2.2-RC\Chordophones\Zithers\Dan Tranh - Gliss.sfz",
        "psaltery": r"VCSL-1.2.2-RC\Chordophones\Zithers\Psaltery, Bowed and Plucked - Pluck.sfz",
        "folk_harp": r"VCSL-1.2.2-RC\Chordophones\Composite Chordophones\Folk Harp.sfz",
        "piano": r"VCSL-1.2.2-RC\Chordophones\Zithers\Grand Piano, Steinway B.sfz",
        "ocarina": r"VCSL-1.2.2-RC\Aerophones\Edge-blown Aerophones\Ocarina, Typical - SusVib.sfz",
        "kalimba": r"VCSL-1.2.2-RC\Idiophones\Plucked Idiophones\Kalimba, Kenya.sfz",
        "mbira": r"VCSL-1.2.2-RC\Idiophones\Plucked Idiophones\Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B.sfz",
        "vibe": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Vibraphone - Soft Mallets.sfz",
        "bowed_vibe": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Vibraphone - Bowed.sfz",
        "xylo": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Xylophone - Medium Mallets.sfz",
        "balafon": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Balafon - Traditional Mallet.sfz",
        "woodblock": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Woodblock.sfz",
        "claves": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Claves.sfz",
        "slit_drum": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Slit Drum.sfz",
        "slapstick": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Slapstick.sfz",
        "triangles": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Triangles.sfz",
        "finger_cym": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Finger Cymbals.sfz",
        "hand_bells": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Bells, Nepalese.sfz",
        "hand_chimes": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Hand Chimes.sfz",
        "tubular": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Tubular Bells 1.sfz",
        "sleigh_bells": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Sleigh Bells.sfz",
        "agogo": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Agogo Bells.sfz",
        "anvil": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Anvil.sfz",
        "cabasa": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Cabasa.sfz",
        "shaker": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Shaker, Small.sfz",
        "guiro": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Guiro.sfz",
        "cajon": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Cajon.sfz",
        "gong1": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Gong 1.sfz",
        "gong2": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Gong 2.sfz",
        "sus_cym": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Suspended Cymbal 1.sfz",
        "mark_trees": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Mark Trees.sfz",
        "bell_tree": r"VCSL-1.2.2-RC\Idiophones\Struck Idiophones\Bell Tree - Stroke.sfz",
        "wine_glass": r"VCSL-1.2.2-RC\Idiophones\Friction Idiophones\Wine Glasses - Slow.sfz",
        "frame_drum": r"VCSL-1.2.2-RC\Membranophones\Struck Membranophones\Frame Drum.sfz",
        "darbuka": r"VCSL-1.2.2-RC\Membranophones\Struck Membranophones\Darbuka.sfz",
        "timpani": r"VCSL-1.2.2-RC\Membranophones\Struck Membranophones\Timpani 1 - Hit.sfz",
        "ocean_drum": r"VCSL-1.2.2-RC\Membranophones\Other Membranophones\Ocean Drum.sfz",
        # Probed Surge XT VST3 synth-craft & mystical presets (hot-swapped on 1 shared Surge instance!)
        "surge_koto": "Plucks/Koto",
        "surge_cute": "Plucks/Cute 1",
        "surge_fun": "Plucks/Fun Key",
        "surge_wblock": "Plucks/Wooden Block Pluck",
        "surge_glass": "Plucks/Glassier",
        "surge_fake_bell": "Keys/Fake Bell",
        "surge_smooth_bell": "Percussion/Smooth Bells",
        "surge_twood": "Percussion/Tuned Wood",
        "surge_asian_flute": "Winds/Asian Flute",
        "surge_gong": "Drums/Gong",
    })

    bgm_wavs = make_bgm_variants(inst)
    make_all_sfx_variants(inst)

    print("\n--- Loudness & Spectrogram Verification (5 BGM Styles + Representative SFX) ---")
    for key, bpm in [("a", 100), ("b", 112), ("c", 84), ("d", 108), ("e", 92)]:
        print(f"\n[Check BGM {key.upper()}]")
        ak.check(bgm_wavs[key], bpm=bpm, png=str(MASTER_DIR / f"bgm_{key}_spec.png"))

    for sample_sfx in ["sfx_boss_purify_d", "sfx_boss_purify_e", "sfx_sizzle_a", "sfx_chop_a", "sfx_wok_b"]:
        print(f"\n[Check {sample_sfx}]")
        ak.check(MASTER_DIR / f"{sample_sfx}.wav", png=str(MASTER_DIR / f"{sample_sfx}_spec.png"))

    # Batch audit ALL 90 WAV masters for zero clipping and healthy peak levels
    import soundfile as sf
    bad = []
    for wav in sorted(MASTER_DIR.glob("*.wav")):
        data, sr = sf.read(str(wav), always_2d=True)
        peak = float(np.max(np.abs(data)))
        clipped = int(np.sum(np.max(np.abs(data), axis=1) >= 0.999))
        if peak < 0.05 or clipped > 0 or sr != SR:
            bad.append((wav.name, peak, clipped, sr))
    print(f"\nMaster WAV Audit: {len(list(MASTER_DIR.glob('*.wav')))} checked, {len(bad)} anomalies")
    if bad:
        for b in bad:
            print("  ANOMALY:", b)
        raise SystemExit(1)

    total_files = list(OUT_WEB_DIR.glob("*.mp3"))
    total_kb = sum(p.stat().st_size for p in total_files) / 1024
    print(f"\nDONE! Generated {len(total_files)} MP3 files ({total_kb:.1f} KB total) in {OUT_WEB_DIR}")


if __name__ == "__main__":
    main()
