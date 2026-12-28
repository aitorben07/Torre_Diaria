"""Motor de la música de Torre Diaria: de partituras escritas en Python a MP3.

No forma parte del juego: solo se usa para rehacer los archivos de `src/musica/`.
Los instrumentos son grabaciones de MuseScore_General (licencia MIT); los
sonidos de cada lugar (olas, gaviotas, viento, hielo) se fabrican aquí.
"""
import random
import subprocess
import tempfile
from pathlib import Path

import mido
import numpy as np

SONIDOS = "/usr/share/sounds/sf3/MuseScore_General_Full.sf3"
HZ = 44100
PULSO = 480
NOTAS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
ACORDES = {
    "C": (0, 4, 7), "Dm": (2, 5, 9), "Em": (4, 7, 11), "F": (5, 9, 0), "G": (7, 11, 2), "Am": (9, 0, 4),
    "C7+": (0, 4, 11), "C6": (0, 4, 9), "Dm7": (2, 5, 0), "Em7": (4, 7, 2), "F7+": (5, 9, 4), "G7": (7, 11, 5), "Am7": (9, 0, 7),
    "Gs": (7, 0, 2), "Fa": (5, 9, 7), "Ca": (0, 2, 7),
}


def nota(n):
    return NOTAS[n[0]] + 12 * (int(n[1]) + 1)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def cerca(clase, centro):
    """La nota de esa clase más próxima a `centro`."""
    return min((clase % 12 + 12 * o for o in range(11)), key=lambda m: abs(m - centro))


def melodia(texto, volumen, desde=0.0, octava=0, largo=None):
    """«E4:1 G4:.5 -:1»: notas con su duración en pulsos, a partir del pulso `desde`. `|` no cuenta."""
    t, notas = 0.0, []
    for trozo in texto.replace("|", " ").split():
        n, d = trozo.split(":")
        if n != "-":
            notas.append((desde + t, float(d), nota(n) + 12 * octava, volumen + (5 if t % 4 == 0 else 0)))
        t += float(d)
    if largo is not None and abs(t - largo) > 1e-6:
        raise ValueError(f"La melodía dura {t} pulsos y no {largo}: {texto[:40]}…")
    return notas


def tercera_abajo(notas, volumen=-10):
    """La segunda voz: la nota de la escala de Do dos grados por debajo."""
    escala = [0, 2, 4, 5, 7, 9, 11]
    salida = []
    for t, d, m, v in notas:
        grado = escala.index(m % 12) - 2
        salida.append((t, d, (m // 12 + grado // 7) * 12 + escala[grado % 7], v + volumen))
    return salida


class Pieza:
    """`pulsos` por compás; `bucle`: se repite sin corte; si no, suena una vez con su cola."""

    def __init__(self, nombre, bpm, compases, pulsos=4, swing=0.5, eco=None, bucle=True, cola=0.0):
        self.nombre, self.bpm, self.swing, self.bucle, self.cola = nombre, bpm, swing, bucle, cola
        self.pulsos = compases * pulsos
        self.dura = self.pulsos * 60 / bpm
        self.eco = eco or {"room-size": 0.5, "level": 0.45, "damp": 0.35, "width": 12}
        self.pistas = {"base": [], "extra": []}
        self.ambiente = Ambiente(self.dura + cola, bucle)

    def seg(self, pulso):
        return pulso * 60 / self.bpm

    def toca(self, programa, volumen, paneo, eco, notas, capa="base", tambor=False, banco=0):
        self.pistas[capa].append((programa, volumen, paneo, eco, notas, tambor, banco))

    def _tiempo(self, t):
        entero, resto = divmod(t, 1)
        return entero + (self.swing if abs(resto - 0.5) < 1e-6 else resto)

    def _midi(self, capa, ruta):
        azar = random.Random(f"{self.nombre}-{capa}")
        f = mido.MidiFile(ticks_per_beat=PULSO)
        f.tracks.append(mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm))]))
        libres = [c for c in range(16) if c != 9]
        for programa, volumen, paneo, eco, notas, tambor, banco in self.pistas[capa]:
            canal = 9 if tambor else libres.pop(0)
            desvio = [(azar.gauss(0, 0.007), azar.randint(-5, 5)) for _ in notas]
            eventos = []
            for vuelta in range(3 if self.bucle else 1):
                for (t, d, m, v), (dt, dv) in zip(notas, desvio):
                    a = max(0, self._tiempo(t) + vuelta * self.pulsos + dt)
                    eventos += [(a, 1, m, max(1, min(127, round(v + dv)))), (a + d * 0.97, 0, m, 0)]
            eventos.sort(key=lambda e: (e[0], e[1]))
            p = mido.MidiTrack()
            p.append(mido.Message("control_change", channel=canal, control=0, value=banco))
            p.append(mido.Message("program_change", channel=canal, program=programa))
            for control, valor in ((7, volumen), (10, paneo), (91, eco)):
                p.append(mido.Message("control_change", channel=canal, control=control, value=valor))
            antes = 0
            for a, suena, m, v in eventos:
                ahora = round(a * PULSO)
                p.append(mido.Message("note_on" if suena else "note_off", channel=canal, note=m, velocity=v, time=ahora - antes))
                antes = ahora
            f.tracks.append(p)
        f.save(ruta)

    def _graba(self, capa, carpeta):
        n = round((self.dura + self.cola) * HZ)
        if not self.pistas[capa]:
            return np.zeros((2, n))
        mid, wav = carpeta / f"{self.nombre}-{capa}.mid", carpeta / f"{self.nombre}-{capa}.raw"
        self._midi(capa, mid)
        eco = [x for k, v in self.eco.items() for x in ("-o", f"synth.reverb.{k}={v}")]
        subprocess.run(["fluidsynth", "-ni", "-q", "-r", str(HZ), "-g", "0.5", "-R", "1", "-C", "0", *eco, "-T", "raw", "-O", "float", "-F", str(wav), SONIDOS, str(mid)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        onda = np.fromfile(wav, dtype="<f4").reshape(-1, 2).T.astype(float)
        # En el bucle se coge la segunda vuelta, que ya lleva la cola de la primera.
        desde = round(self.dura * HZ) if self.bucle else 0
        onda = onda[:, desde:desde + n]
        return np.pad(onda, ((0, 0), (0, n - onda.shape[1])))

    def exporta(self, destino):
        with tempfile.TemporaryDirectory() as t:
            carpeta = Path(t)
            base = self._graba("base", carpeta) + self.ambiente.onda * 1.45
            extra = self._graba("extra", carpeta)
            if self.pistas["extra"]:
                # La segunda pista se tiene que notar al entrar: 6 dB por debajo de la base, ni más ni menos.
                extra *= 0.5 * np.sqrt((base**2).mean() / (extra**2).mean())
            junto = base + extra
            sube = min(10 ** ((-18 - sonoridad(junto, carpeta)) / 20), 0.84 / np.abs(junto).max())
            capas = {"base": base} if not self.pistas["extra"] else {"base": base, "extra": extra}
            for capa, onda in capas.items():
                onda = onda * sube
                if self.bucle:
                    # Un trozo de más por cada lado: el juego repite justo `dura` segundos en cualquier punto, y el retraso del MP3 da igual.
                    onda = np.concatenate([onda[:, -HZ // 10:], onda, onda[:, :HZ // 5]], axis=1)
                else:
                    fin = min(HZ, onda.shape[1])
                    onda[:, -fin:] *= np.linspace(1, 0, fin)
                nombre = self.nombre if not self.pistas["extra"] else f"{self.nombre}-{capa}"
                canales, tasa = (["-ac", "1"], "56k") if capa == "extra" else ([], "80k")
                crudo = onda.T.astype("<f4").tobytes()
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(HZ), "-ac", "2", "-i", "-", *canales, "-ar", "32000", "-c:a", "libmp3lame", "-b:a", tasa, "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "0", str(destino / f"{nombre}.mp3")], input=crudo, check=True)
            print(f"{self.nombre}: {self.dura:.4f} s, {20 * np.log10(sube):+.1f} dB, pico {20 * np.log10(np.abs(junto).max() * sube):.1f} dB")
        return junto * sube


def sonoridad(onda, carpeta):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(HZ), "-ac", "2", "-i", "-", "-af", "loudnorm=print_format=summary", "-f", "null", "-"], input=onda.T.astype("<f4").tobytes(), capture_output=True)
    linea = next(l for l in r.stderr.decode().splitlines() if "Input Integrated" in l)
    return float(linea.split(":")[1].split()[0])


class Ambiente:
    """Los sonidos del lugar, en segundos. En un bucle, lo que pasa del final sigue por el principio."""

    def __init__(self, dura, bucle):
        self.n = round(dura * HZ)
        self.bucle = bucle
        self.onda = np.zeros((2, self.n))
        self.azar = np.random.default_rng(7)

    def pon(self, t, sonido, volumen, paneo=0.0, eco=0.0):
        """`paneo` de -1 a 1; `eco`: cola de sala en segundos."""
        if eco:
            cola = self.azar.standard_normal(round(eco * HZ)) * np.exp(-np.linspace(0, 6, round(eco * HZ)))
            largo = len(sonido) + len(cola)
            mojado = np.fft.irfft(np.fft.rfft(sonido, largo) * np.fft.rfft(cola, largo), largo)
            pico = np.abs(mojado).max() or 1
            sonido = np.pad(sonido, (0, len(cola))) * 0.6 + mojado / pico * 0.5
        a = (paneo + 1) * np.pi / 4
        donde = round(t * HZ) + np.arange(len(sonido))
        if self.bucle:
            donde %= self.n
        else:
            vale = donde < self.n
            donde, sonido = donde[vale], sonido[vale]
        for canal, g in enumerate((np.cos(a), np.sin(a))):
            np.add.at(self.onda[canal], donde, sonido * volumen * g)

    def ruido(self, grave, agudo, forma, volumen):
        """Ruido entre dos frecuencias, sin corte al repetirse; `forma(t)` va de 0 a 1 con la vuelta."""
        t = np.arange(self.n) / self.n
        for canal in (0, 1):
            f = np.fft.rfftfreq(self.n, 1 / HZ)
            fase = self.azar.uniform(0, 2 * np.pi, len(f))
            peso = np.exp(-(np.log(np.maximum(f, 1) / np.sqrt(grave * agudo)) / np.log(agudo / grave) * 1.7) ** 2)
            onda = np.fft.irfft(peso * np.exp(1j * fase), self.n)
            self.onda[canal] += onda / onda.std() * forma((t + canal * 0.013) % 1) * volumen


def _t(d):
    return np.arange(round(d * HZ)) / HZ


def _bordes(onda, sube=0.01, baja=0.05):
    a, b = (min(round(s * HZ), len(onda) // 2) for s in (sube, baja))
    onda[:a] *= np.linspace(0, 1, a)
    onda[-b:] *= np.linspace(1, 0, b)
    return onda


def gaviota(tono=1.0, gritos=3):
    partes = []
    for i in range(gritos):
        d = 0.42 - 0.06 * i
        t = _t(d)
        x = t / d
        f = tono * (850 + 700 * np.sin(np.pi * x ** 0.55) - 180 * x)
        fase = 2 * np.pi * np.cumsum(f) / HZ
        voz = sum(np.sin(fase * k) / k ** 1.1 for k in range(1, 7)) * (1 + 0.35 * np.sin(2 * np.pi * 38 * t))
        partes += [_bordes(voz * np.sin(np.pi * x) ** 0.7 * (1 - 0.18 * i)), np.zeros(round(0.09 * HZ))]
    return np.concatenate(partes) / 3


def sirena(notas, d):
    """Sirena de barco afinada."""
    t = _t(d)
    onda = sum(sum(np.sin(2 * np.pi * hz(m) * k * t + k) / k ** 1.3 for k in range(1, 9)) for m in notas)
    return _bordes(onda * (1 + 0.04 * np.sin(2 * np.pi * 5 * t)), 0.35, 0.9) / 4


def campana(m, d=2.5, parciales=((1, 1), (2.0, .5), (2.4, .35), (3.0, .25), (4.5, .16), (5.33, .1))):
    t = _t(d)
    return _bordes(sum(g * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * (1.6 + r * .9)) for r, g in parciales), 0.002, 0.1)


def timbre_bici(m=88):
    uno = np.concatenate([campana(m, 0.07, ((1, 1), (2.7, .5), (5.1, .3))) for _ in range(5)] + [campana(m, 0.7, ((1, 1), (2.7, .4)))])
    return np.concatenate([uno, uno * 0.8])


def claxon(notas, veces=2):
    t = _t(0.16)
    uno = _bordes(sum(np.tanh(2 * np.sin(2 * np.pi * hz(m) * t)) for m in notas), 0.01, 0.04)
    return np.concatenate([np.concatenate([uno, np.zeros(round(0.07 * HZ))]) for _ in range(veces)]) / 3


def tren(d, pulso):
    """Traqueteo de un tren lejano, al compás."""
    azar = np.random.default_rng(3)
    onda = np.zeros(round(d * HZ))
    golpe = azar.standard_normal(round(0.05 * HZ)) * np.exp(-np.linspace(0, 7, round(0.05 * HZ)))
    golpe = np.convolve(golpe, np.ones(24) / 24, "same")
    i = 0
    while (i + 1) * pulso < d:
        for dt, g in ((0, 1), (0.16, .8)):
            a = round((i * pulso + dt * pulso) * HZ)
            onda[a:a + len(golpe)] += golpe[: len(onda) - a] * g
        i += 1
    return onda * np.sin(np.pi * np.linspace(0, 1, len(onda))) * 4


def pajaro(semilla=0):
    azar = np.random.default_rng(semilla)
    partes = []
    for _ in range(azar.integers(3, 6)):
        d = azar.uniform(0.06, 0.13)
        t = _t(d)
        f = azar.uniform(2600, 3600) + azar.uniform(-900, 1100) * t / d + 220 * np.sin(2 * np.pi * 32 * t)
        partes += [_bordes(np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.sin(np.pi * t / d), 0.005, 0.01), np.zeros(round(azar.uniform(0.03, 0.09) * HZ))]
    return np.concatenate(partes)


def silbido(d, desde, hasta, semilla=0):
    """Racha de viento que silba entre dos alturas."""
    t = _t(d)
    x = t / d
    f = desde + (hasta - desde) * np.sin(np.pi * x) ** 2
    fino = np.random.default_rng(semilla).standard_normal(len(t))
    suave = np.convolve(fino, np.ones(900) / 900, "same")
    fase = 2 * np.pi * np.cumsum(f * (1 + suave * 0.5)) / HZ
    aire = np.convolve(fino, np.ones(60) / 60, "same")
    return (np.sin(fase) * 0.5 + aire * 2.2) * np.sin(np.pi * x) ** 1.6


def hielo(semilla=0):
    """El «piu» grave de un lago helado que cruje."""
    azar = np.random.default_rng(semilla)
    d = 0.55
    t = _t(d)
    f = 120 + azar.uniform(1700, 2600) * np.exp(-t * 26)
    onda = np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.exp(-t * 9)
    onda[:400] += azar.standard_normal(400) * np.linspace(1, 0, 400) * 0.7
    return _bordes(onda, 0.001, 0.1)


def gota(m):
    t = _t(0.25)
    f = hz(m) * (1 + 0.35 * np.exp(-t * 60))
    return _bordes(np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.exp(-t * 22), 0.002, 0.05)


def chapuzon():
    azar = np.random.default_rng(5)
    t = _t(1.3)
    aire = np.convolve(azar.standard_normal(len(t)), np.ones(14) / 14, "same") * (1 - np.exp(-t * 60)) * np.exp(-t * 4) * 3
    for i in range(9):
        a = round((0.2 + i * 0.09) * HZ)
        b = gota(int(azar.integers(66, 84)))
        aire[a:a + len(b)] += b * 0.5
    return _bordes(aire, 0.003, 0.2)
