"""Muestras de música del estudio de la séptima versión. No forma parte del juego.

Dos bucles con el mismo motivo (cuatro notas que suben, como piezas que se
apilan), uno para el Puerto y otro para el Glaciar, con instrumentos grabados.
Composición original. Sonidos: MuseScore_General (licencia MIT).

Necesita: apt install fluidsynth musescore-general-soundfont, ffmpeg y pip install mido
Uso: python3 muestras-musica.py <carpeta de salida>
"""
import random, subprocess, sys
from pathlib import Path
import mido

SONIDOS = "/usr/share/sounds/sf3/MuseScore_General_Full.sf3"
PULSO = 480
random.seed(7)
N = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
midi = lambda n: N[n[0]] + 12 * (int(n[1]) + 1)
TRIADA = {"C": (0, 4, 7), "Am": (9, 0, 4), "F": (5, 9, 0), "G": (7, 11, 2), "Em": (4, 7, 11), "Dm": (2, 5, 9)}


def cerca(clase, centro):
    """La nota de esa clase más próxima a `centro`."""
    return min((clase + 12 * o for o in range(11)), key=lambda m: abs(m - centro))


class Pieza:
    def __init__(self, bpm, acordes, swing=0.5):
        self.bpm, self.acordes, self.swing, self.pistas = bpm, acordes, swing, []

    def pista(self, programa, volumen, paneo, eco, notas, canal=None):
        self.pistas.append((programa, volumen, paneo, eco, notas, canal))

    def tiempo(self, t):
        entero, resto = divmod(t, 1)
        if abs(resto - 0.5) < 1e-6:
            resto = self.swing
        return entero + resto

    def midi(self, ruta):
        """Dos vueltas seguidas: el bucle es la segunda, que ya lleva la cola de la primera."""
        largo = len(self.acordes) * 4
        f = mido.MidiFile(ticks_per_beat=PULSO)
        inicio = mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm))])
        f.tracks.append(inicio)
        libres = [c for c in range(16) if c != 9]
        for programa, volumen, paneo, eco, notas, canal in self.pistas:
            c = 9 if canal == 9 else libres.pop(0)
            ev = []
            desvio = [(random.gauss(0, 0.008), random.randint(-5, 5)) for _ in notas]
            for vuelta in range(3):
                for (t, d, m, v), (dt, dv) in zip(notas, desvio):
                    a = max(0, self.tiempo(t) + vuelta * largo + dt)
                    ev.append((a, 1, m, max(1, min(127, v + dv))))
                    ev.append((a + d * 0.96, 0, m, 0))
            ev.sort(key=lambda e: (e[0], e[1]))
            p = mido.MidiTrack([mido.Message("program_change", channel=c, program=programa)] if c != 9 else [])
            for control, valor in ((7, volumen), (10, paneo), (91, eco)):
                p.append(mido.Message("control_change", channel=c, control=control, value=valor))
            antes = 0
            for a, on, m, v in ev:
                ahora = round(a * PULSO)
                p.append(mido.Message("note_on" if on else "note_off", channel=c, note=m, velocity=v, time=ahora - antes))
                antes = ahora
            f.tracks.append(p)
        f.save(ruta)
        return largo * 60 / self.bpm

    def grabar(self, carpeta, nombre, eco):
        mid, wav = carpeta / f"{nombre}.mid", carpeta / f"{nombre}.wav"
        dura = self.midi(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-r", "44100", "-g", "0.5", "-R", "1", "-C", "0", *[x for k, v in eco.items() for x in ("-o", f"synth.reverb.{k}={v}")], "-F", str(wav), SONIDOS, str(mid)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # Dos vueltas del bucle para oír la unión; en el juego sería una.
        corte = f"atrim=start={dura}:end={dura * 2},asetpts=PTS-STARTPTS,volume={{}}dB,aloop=1:size={round(dura * 44100)}"
        medir = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", corte.format(0) + ",loudnorm=print_format=summary", "-f", "null", "-"], capture_output=True, text=True).stderr
        dato = lambda clave: float(next(l for l in medir.splitlines() if clave in l).split(":")[1].split()[0])
        sube = min(-18 - dato("Input Integrated"), -1.5 - dato("Input True Peak"))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", corte.format(round(sube, 2)), "-b:a", "160k", str(carpeta / f"{nombre}.mp3")], check=True)
        print(f"{nombre}: bucle de {dura:.1f} s, {sube:+.1f} dB, pico final {dato('Input True Peak') + sube:.1f} dB")


def melodia(texto, volumen, octava=0):
    """«E4:1 G4:.5 -:1»: notas con su duración en pulsos."""
    t, notas = 0.0, []
    for trozo in texto.split():
        n, d = trozo.split(":")
        if n != "-":
            notas.append((t, float(d), midi(n) + 12 * octava, volumen + (6 if t % 4 == 0 else 0)))
        t += float(d)
    return notas, t


def desde(notas, compas):
    return [(t + compas * 4, d, m, v) for t, d, m, v in notas]


def puerto():
    ac = "C Am F G C Em F G F G Em Am F G C G".split()
    p = Pieza(108, ac, swing=0.6)
    # Parte A: el motivo (Do, Mi, Sol, La) sube como una torre y contesta bajando.
    a, la = melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  E4:.5 G4:.5 A4:.5 C5:1.5 A4:1  C5:.5 A4:.5 G4:.5 A4:1.5 C5:1  D5:2 G4:1.5 G4:.5 "
                    "C4:.5 E4:.5 G4:.5 A4:1.5 C5:1  E5:1.5 D5:.5 C5:1 G4:1  A4:.5 C5:.5 A4:.5 G4:1.5 E4:1  D4:3 -:1", 84)
    b, lb = melodia("A4:1 C5:.5 A4:.5 C5:1 D5:1  D5:1.5 C5:.5 A4:1 G4:1  G4:1 E4:.5 G4:.5 A4:1 G4:1  E4:1.5 G4:.5 A4:2 "
                    "C5:1 A4:.5 C5:.5 D5:1 E5:1  G5:1.5 E5:.5 D5:1 C5:1  C5:3 -:1  -:1 G4:.5 A4:.5 G4:1 E4:1", 80)
    assert la == lb == 32, (la, lb)
    p.pista(71, 98, 54, 45, a)                                  # clarinete
    p.pista(21, 70, 76, 45, desde(b, 8))                        # acordeón
    p.pista(9, 58, 84, 70, [(t, d, m + 12, v - 22) for t, d, m, v in desde(b, 8) if t % 2 == 0] + [(28 + i, .5, midi(n) + 12, 58) for i, n in enumerate(("D5", "G5", "A5", "D5"))])
    bajo, guitarra, pizz, cuerda, bat = [], [], [], [], []
    for c, x in enumerate(ac):
        t, tri = c * 4, TRIADA[x]
        sig = TRIADA[ac[(c + 1) % len(ac)]][0]
        r = cerca(tri[0], 40)
        bajo += [(t, 1.4, r, 92), (t + 1.5, .5, r, 66), (t + 2, 1.2, cerca(tri[2], 43), 84), (t + 3.5, .5, cerca(sig, 41) - (2 if sig != 0 else 1), 64)]
        voz = sorted(cerca(k, 60) for k in tri)
        for g in (1, 1.5, 3, 3.5):
            for j, m in enumerate([cerca(tri[0], 50)] * (g in (1, 3)) + voz):
                guitarra.append((t + g + j * .018, .42, m, 62 if g in (1, 3) else 48))
        for g, k in ((0, 0), (.5, 1), (1, 2), (2, 1), (2.5, 2), (3, 0)):
            pizz.append((t + g, .4, cerca(tri[k], 74), 50 if c < 8 else 60))
        if c >= 8:
            cuerda += [(t, 4, m, 50) for m in voz]
        for g in range(8):
            bat.append((t + g / 2, .2, 70, 52 if g % 2 else 34))    # maraca
        bat += [(t, .2, 36, 58), (t + 2, .2, 36, 48), (t + 1, .2, 37, 44), (t + 3, .2, 37, 48)]
        if c % 4 == 3:
            bat += [(t + 3.5, .2, 76, 50), (t + 3, .2, 77, 46)]
    p.pista(32, 100, 64, 18, bajo)
    p.pista(24, 82, 44, 35, guitarra)
    p.pista(45, 66, 92, 55, pizz)
    p.pista(48, 58, 64, 70, cuerda)
    p.pista(0, 82, 64, 25, bat, canal=9)
    return p


def glaciar():
    ac = "Am F C G Am Em F G F G Em Am F G Am Am".split()
    p = Pieza(84, ac)
    # El mismo motivo, más lento y abierto: es el del Puerto oído de lejos.
    a, la = melodia("C4:1 E4:1 G4:2  A4:3 G4:1  E4:1 G4:1 C5:2  D5:3 -:1  C5:1 A4:1 E4:2  G4:3 E4:1  A4:1 C5:1 A4:2  G4:3 -:1", 76)
    b, lb = melodia("A4:1 C5:1 D5:2  D5:1 C5:1 A4:2  G4:2 E4:1 G4:1  A4:3 -:1  C5:1 D5:1 E5:2  D5:2 G4:2  A4:4  -:4", 82)
    assert la == lb == 32, (la, lb)
    p.pista(68, 88, 58, 85, a)                                  # oboe
    p.pista(60, 82, 72, 95, [(t, d, m - 12, v) for t, d, m, v in desde(b, 8)])   # trompa
    p.pista(40, 62, 50, 90, desde(b, 8))                        # violín
    celesta, arpa, cuerda, grave, coro, bat = [], [], [], [], [], []
    for c, x in enumerate(ac):
        t, tri = c * 4, TRIADA[x]
        alto = sorted(cerca(k, 79) for k in tri)
        for g, k in enumerate((0, 1, 2, 1, 0, 2, 1, 2)):
            celesta.append((t + g / 2, .9, alto[k], (54 if g % 4 == 0 else 40) - (8 if c >= 8 else 0)))
        for g, m in enumerate((cerca(tri[0], 48), cerca(tri[2], 53), cerca(tri[0], 60), cerca(tri[1], 64))):
            arpa.append((t + g, 2.2, m, 66 - 5 * g))
        voz = sorted(cerca(k, 62) for k in tri)
        cuerda += [(t, 4.1, m, 46 if c < 8 else 60) for m in voz]
        grave += [(t, 4, cerca(tri[0], 38), 60 if c < 8 else 72)]
        if c >= 8:
            coro += [(t, 4.1, m, 50) for m in (cerca(tri[0], 67), cerca(tri[1], 71))]
        bat += [(t + g, .2, 83, 40 if g % 2 else 28) for g in range(4)] if c >= 4 else []   # cascabeles
    p.pista(8, 84, 82, 80, celesta)
    p.pista(46, 84, 42, 70, arpa)
    p.pista(49, 74, 64, 90, cuerda)
    p.pista(43, 80, 64, 50, grave)
    p.pista(52, 52, 64, 100, coro)
    p.pista(0, 48, 74, 70, bat, canal=9)
    return p


if __name__ == "__main__":
    carpeta = Path(sys.argv[1]); carpeta.mkdir(parents=True, exist_ok=True)
    puerto().grabar(carpeta, "muestra-puerto", {"room-size": 0.35, "level": 0.35, "damp": 0.4, "width": 8})
    glaciar().grabar(carpeta, "muestra-glaciar", {"room-size": 0.8, "level": 0.6, "damp": 0.25, "width": 25})
