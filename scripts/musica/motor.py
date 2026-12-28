"""Motor de la música de Torre Diaria: de partituras escritas en Python a MP3.

No forma parte del juego: solo se usa para rehacer los archivos de `src/musica/`.
Los instrumentos son grabaciones de MuseScore_General (licencia MIT); los
sonidos de cada lugar y las voces de las cajas, en `sonidos.py`.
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
        self.fuerza = None  # En las escenas: `[(segundo, 0 a 1)]`, lo que se oye la música. Para callarla antes de un golpe.

    def seg(self, pulso):
        return pulso * 60 / self.bpm

    def toca(self, programa, volumen, paneo, eco, notas, capa="base", tambor=False, banco=0, expresion=()):
        """`expresion`: `[(pulso, 0 a 127)]`, para que un instrumento crezca o se apague."""
        self.pistas[capa].append((programa, volumen, paneo, eco, notas, tambor, banco, expresion))

    def _tiempo(self, t):
        entero, resto = divmod(t, 1)
        return entero + (self.swing if abs(resto - 0.5) < 1e-6 else resto)

    def _midi(self, capa, ruta, pistas):
        azar = random.Random(f"{self.nombre}-{capa}")
        f = mido.MidiFile(ticks_per_beat=PULSO)
        f.tracks.append(mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm))]))
        libres = [c for c in range(16) if c != 9]
        for programa, volumen, paneo, eco, notas, tambor, banco, expresion in pistas:
            canal = 9 if tambor else libres.pop(0)
            desvio = [(azar.gauss(0, 0.007), azar.randint(-5, 5)) for _ in notas]
            eventos = []
            for vuelta in range(3 if self.bucle else 1):
                for (t, d, m, v), (dt, dv) in zip(notas, desvio):
                    a = max(0, self._tiempo(t) + vuelta * self.pulsos + dt)
                    eventos += [(a, 1, m, max(1, min(127, round(v + dv)))), (a + d * 0.97, 0, m, 0)]
            for (a, x), (b, y) in zip(expresion, expresion[1:]):
                pasos = max(1, round((b - a) * 12))
                eventos += [(a + (b - a) * i / pasos, -1, round(x + (y - x) * i / pasos), 0) for i in range(pasos + 1)]
            eventos.sort(key=lambda e: (e[0], e[1]))
            p = mido.MidiTrack()
            p.append(mido.Message("control_change", channel=canal, control=0, value=banco))
            p.append(mido.Message("program_change", channel=canal, program=programa))
            for control, valor in ((7, volumen), (10, paneo), (91, eco)):
                p.append(mido.Message("control_change", channel=canal, control=control, value=valor))
            antes = 0
            for a, suena, m, v in eventos:
                ahora = round(a * PULSO)
                if suena < 0:
                    p.append(mido.Message("control_change", channel=canal, control=11, value=m, time=ahora - antes))
                else:
                    p.append(mido.Message("note_on" if suena else "note_off", channel=canal, note=m, velocity=v, time=ahora - antes))
                antes = ahora
            f.tracks.append(p)
        f.save(ruta)

    def _graba(self, capa, carpeta):
        n = round((self.dura + self.cola) * HZ)
        if not self.pistas[capa]:
            return np.zeros((2, n))
        # Solo caben 15 instrumentos a la vez: los de más, en otra pasada.
        tandas = [[]]
        for pista in self.pistas[capa]:
            if sum(not otra[5] for otra in tandas[-1]) == 15 and not pista[5]:
                tandas.append([])
            tandas[-1].append(pista)
        return sum(self._tanda(capa, carpeta, pistas, n) for pistas in tandas)

    def _tanda(self, capa, carpeta, pistas, n):
        mid, wav = carpeta / f"{self.nombre}-{capa}.mid", carpeta / f"{self.nombre}-{capa}.raw"
        self._midi(capa, mid, pistas)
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
            base = self._graba("base", carpeta)
            extra = self._graba("extra", carpeta)
            if np.any(self.ambiente.onda):
                # En las escenas mandan las voces y los golpes: la música baja un poco mientras suenan.
                base = base / np.sqrt((base**2).mean()) * 0.06
                if self.fuerza:
                    base *= np.interp(np.arange(base.shape[1]) / HZ, *zip(*self.fuerza))
                fuerza = np.abs(self.ambiente.onda).max(axis=0)
                n = HZ // 5
                nivel = np.convolve(np.pad(np.maximum.reduceat(fuerza, np.arange(0, len(fuerza), n)), 1, "edge"), (0.25, 0.5, 0.25), "valid")
                base *= 1 - 0.55 * np.minimum(1, np.interp(np.arange(len(fuerza)), np.arange(len(nivel)) * n + n / 2, nivel) / 0.12)
                base += self.ambiente.onda
            if self.pistas["extra"]:
                # La segunda pista se tiene que notar al entrar: 6 dB por debajo de la base, ni más ni menos.
                extra *= 0.5 * np.sqrt((base**2).mean() / (extra**2).mean())
            junto = base + extra
            sube = min(10 ** ((-18 - sonoridad(junto, carpeta)) / 20), 0.84 / np.abs(junto).max())
            capas = {"base": base} if not self.pistas["extra"] else {"base": base, "extra": extra}
            for capa, onda in capas.items():
                nombre = self.nombre if not self.pistas["extra"] else f"{self.nombre}-{capa}"
                escribe(onda * sube, destino / f"{nombre}.mp3", self.bucle, capa == "extra")
            print(f"{self.nombre}: {self.dura:.4f} s, {20 * np.log10(sube):+.1f} dB, pico {20 * np.log10(np.abs(junto).max() * sube):.1f} dB")
        return junto * sube


def escribe(onda, ruta, bucle, mono=False):
    if bucle:
        # Un trozo de más por cada lado: el juego repite justo lo que dura en cualquier punto, y el retraso del MP3 da igual.
        onda = np.concatenate([onda[:, -HZ // 10:], onda, onda[:, :HZ // 5]], axis=1)
    else:
        fin = min(HZ, onda.shape[1])
        onda = onda.copy()
        onda[:, -fin:] *= np.linspace(1, 0, fin)
    canales, tasa = (["-ac", "1"], "56k") if mono else ([], "80k")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(HZ), "-ac", "2", "-i", "-", *canales, "-ar", "32000", "-c:a", "libmp3lame", "-b:a", tasa, "-map_metadata", "-1", str(ruta)], input=onda.T.astype("<f4").tobytes(), check=True)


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

    def cruza(self, t, sonido, volumen, desde=-1.0, hasta=1.0):
        """Un sonido que pasa de un lado a otro."""
        lado = np.linspace(desde, hasta, len(sonido))
        donde = round(t * HZ) + np.arange(len(sonido))
        vale = np.ones(len(sonido), bool) if self.bucle else donde < self.n
        for canal, g in enumerate((np.cos((lado + 1) * np.pi / 4), np.sin((lado + 1) * np.pi / 4))):
            np.add.at(self.onda[canal], donde[vale] % self.n, (sonido * volumen * g)[vale])

    def sigue(self, grave, agudo, puntos, volumen):
        """Un rumor del lugar (viento, lluvia, mar) que va por donde digan los `puntos` `(segundo, 0 a 1)`."""
        dura = self.n / HZ
        self.ruido(grave, agudo, lambda x: np.interp(x * dura, *zip(*puntos)), volumen)

    def ruido(self, grave, agudo, forma, volumen):
        """Ruido entre dos frecuencias, sin corte al repetirse; `forma(t)` va de 0 a 1 con la vuelta."""
        t = np.arange(self.n) / self.n
        for canal in (0, 1):
            f = np.fft.rfftfreq(self.n, 1 / HZ)
            fase = self.azar.uniform(0, 2 * np.pi, len(f))
            peso = np.exp(-(np.log(np.maximum(f, 1) / np.sqrt(grave * agudo)) / np.log(agudo / grave) * 1.7) ** 2)
            onda = np.fft.irfft(peso * np.exp(1j * fase), self.n)
            self.onda[canal] += onda / onda.std() * forma((t + canal * 0.013) % 1) * volumen
