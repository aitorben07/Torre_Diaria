"""Los sonidos del juego que no son música: los de cada lugar, los golpes de las
escenas y las voces de las cajas. Casi todos se fabrican; el mar, el viento y
los pájaros son grabaciones del mismo banco que los instrumentos (MIT).
Todos devuelven una onda mono con su pico cerca de 1.
"""
import json
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

import mido
import numpy as np

from motor import HZ, PULSO, SONIDOS, hz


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


def _pico(onda):
    return onda / (np.abs(onda).max() or 1)


def _filtra(onda, grave, agudo):
    f = np.fft.rfft(onda)
    x = np.fft.rfftfreq(len(onda), 1 / HZ)
    f *= 1 / np.sqrt(1 + (grave / np.maximum(x, 1)) ** 6) / np.sqrt(1 + (x / agudo) ** 6)
    return np.fft.irfft(f, len(onda))


def _azar(d, semilla=0):
    return np.random.default_rng(semilla).standard_normal(round(d * HZ))


@lru_cache
def grabado(programa, m, d, v=100):
    """Una nota larga del banco, tal cual: 122 es el mar, 123 un pájaro."""
    with tempfile.TemporaryDirectory() as t:
        mid, crudo = Path(t) / "n.mid", Path(t) / "n.raw"
        f = mido.MidiFile(ticks_per_beat=PULSO)
        f.tracks.append(mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=1_000_000), mido.Message("program_change", program=programa), mido.Message("note_on", note=m, velocity=v), mido.Message("note_off", note=m, time=round(d * PULSO))]))
        f.save(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-r", str(HZ), "-g", "0.8", "-R", "0", "-C", "0", "-T", "raw", "-O", "float", "-F", str(crudo), SONIDOS, str(mid)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        onda = np.fromfile(crudo, dtype="<f4").reshape(-1, 2).mean(axis=1).astype(float)
    n = round(d * HZ)
    return _bordes(_pico(np.pad(onda, (0, max(0, n - len(onda))))[:n]), 0.05, min(0.6, d / 3))


def llamada(tono=1.0, gritos=7):
    """El reclamo largo de una gaviota: cada vez más corto y más seguido."""
    partes = []
    for i in range(gritos):
        d = 0.5 * 0.82 ** i + 0.08
        t = _t(d)
        x = t / d
        f = tono * (780 + 620 * np.exp(-((x - 0.3) / 0.28) ** 2) - 120 * x)
        fase = 2 * np.pi * np.cumsum(f) / HZ
        voz = sum(np.sin(fase * k) * np.exp(-((k * f - 2300) / 1500) ** 2) for k in range(1, 8)) + 0.4 * np.sin(fase)
        partes += [_bordes(voz * np.sin(np.pi * x) ** 0.6 * (1 + 0.25 * np.sin(2 * np.pi * 55 * t)), 0.01, 0.05), np.zeros(round(0.06 * HZ))]
    return _pico(np.concatenate(partes))


def aleteo(veces=6, cada=0.13):
    return _pico(np.concatenate([_bordes(_filtra(_azar(cada, i), 150, 1400) * np.sin(np.pi * np.linspace(0, 1, round(cada * HZ))) ** 3) for i in range(veces)]))


def coche(d=3.2, tono=1.0, semilla=0):
    """Un coche que pasa: motor y ruedas, más agudo al venir que al irse."""
    t = _t(d)
    x = t / d
    paso_ = 1.07 - 0.14 / (1 + np.exp(-(x - 0.5) * 22))
    fase = 2 * np.pi * np.cumsum(78 * tono * paso_) / HZ
    motor = sum(np.sin(fase * k + k * k) / k ** 0.9 for k in range(1, 14)) * 0.22
    ruedas = _filtra(_azar(d, semilla), 350, 2400)
    ruedas /= np.abs(ruedas).max()
    return _pico((_filtra(motor, 60, 1300) + ruedas * 1.1) / (1 + ((x - 0.5) * 7) ** 2)) * np.sin(np.pi * x) ** 0.5


def frenazo(d=0.5):
    t = _t(d)
    f = 1500 + 120 * np.sin(2 * np.pi * 31 * t) - 260 * t / d
    return _bordes(_pico(np.sin(2 * np.pi * np.cumsum(f) / HZ) + 0.5 * _filtra(_azar(d, 9), 900, 3500)) * np.exp(-t * 3), 0.02, 0.15)


def tranvia(veces=2):
    """La campana del tranvía: «tan, tan»."""
    uno = campana(79, 0.9, ((1, 1), (2.76, .6), (5.4, .35), (8.9, .15)))
    onda = np.zeros(round((0.26 * veces + 0.9) * HZ))
    for i in range(veces):
        a = round(i * 0.26 * HZ)
        onda[a:a + len(uno)] += uno[: len(onda) - a]
    return _pico(onda)


def semaforo(veces=6):
    t = _t(0.06)
    return np.concatenate([np.concatenate([_bordes(np.sin(2 * np.pi * 1760 * t), 0.004, 0.02), np.zeros(round(0.26 * HZ))]) for _ in range(veces)])


def golpe(tono=1.0, semilla=0):
    """Una caja de cartón que cae o se apila."""
    t = _t(0.26)
    f = 150 * tono * np.exp(-t * 7) + 62 * tono
    return _bordes(_pico(np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.exp(-t * 17) + 0.55 * _filtra(_azar(0.26, semilla), 260 * tono, 1500) / 0.5 * np.exp(-t * 48)), 0.001, 0.06)


def salto(tono=1.0, d=0.24):
    t = _t(d)
    f = tono * (300 + 520 * (t / d) ** 0.8)
    return _bordes(np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.sin(np.pi * t / d) ** 0.7, 0.01, 0.05)


def papel(d=0.35, semilla=0):
    """Un papel que se arranca o se agita."""
    azar = np.random.default_rng(semilla)
    x = _t(d) / d
    grano = np.repeat(azar.uniform(0, 1, len(x) // 220 + 1), 220)[: len(x)] ** 3
    return _bordes(_pico(_filtra(_azar(d, semilla), 1400, 7000) * (0.15 + grano) * np.sin(np.pi * x) ** 0.4), 0.003, 0.04)


def cuerda(d=0.7, semilla=0):
    """Una cuerda o una madera que cruje."""
    t = _t(d)
    azar = np.random.default_rng(semilla)
    f = 34 + 26 * np.sin(np.pi * t / d) + azar.uniform(0, 10)
    dientes = (np.cumsum(f) / HZ) % 1
    return _bordes(_pico(_filtra(np.exp(-dientes * 14), 350, 1900)) * np.sin(np.pi * t / d) ** 0.6, 0.02, 0.1)


def trueno(d=3.6, semilla=2):
    t = _t(d)
    rueda = 1 + 0.6 * np.sin(2 * np.pi * 1.9 * t + 1) * np.sin(2 * np.pi * 0.7 * t)
    chasca = _filtra(_azar(d, semilla + 1), 400, 4000)
    return _bordes(_pico(_filtra(_azar(d, semilla), 35, 240) * rueda * np.exp(-t * 1.1)) + 0.5 * _pico(chasca) * np.exp(-t * 12), 0.004, 0.8)


def rafaga(d=2.0, semilla=0, grave=220, agudo=1300):
    x = _t(d) / d
    return _pico(_filtra(_azar(d, semilla), grave, agudo) * np.sin(np.pi * x) ** 1.5)


def quemador(d=1.4):
    """La llama del globo."""
    x = _t(d) / d
    return _bordes(_pico(_filtra(_azar(d, 4), 90, 900)) * np.minimum(1, x * 14) * (1 - x) ** 0.5, 0.02, 0.2)


def nieve_pisada(veces=4, cada=0.31):
    partes = []
    for i in range(veces):
        t = _t(cada)
        partes.append(_filtra(_azar(cada, i + 40), 900, 4200) * (np.exp(-t * 22) + 0.6 * np.exp(-((t - 0.09) / 0.025) ** 2)))
    return _pico(np.concatenate(partes))


def pio(veces=3, tono=1.0, semilla=0):
    """Un polluelo."""
    azar = np.random.default_rng(semilla)
    partes = []
    for _ in range(veces):
        d = azar.uniform(0.09, 0.14)
        t = _t(d)
        f = tono * (3100 + 900 * np.sin(np.pi * t / d) - 500 * t / d)
        partes += [_bordes(np.sin(2 * np.pi * np.cumsum(f) / HZ) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / HZ), 0.01, 0.04), np.zeros(round(azar.uniform(0.07, 0.13) * HZ))]
    return _pico(np.concatenate(partes))


def iris(d=1.3, abre=True):
    """El ojo de la cámara que se abre o se cierra: un soplo que sube o baja con un brillo detrás."""
    t = _t(d)
    x = t / d if abre else 1 - t / d
    f = 240 + 900 * x ** 2
    soplo = _filtra(_azar(d, 31), 300, 2600) * (0.2 + 0.8 * x) * np.sin(np.pi * t / d) ** 1.2
    return _pico(soplo / np.abs(soplo).max() + 0.25 * np.sin(2 * np.pi * np.cumsum(f) / HZ) * np.sin(np.pi * t / d) ** 2)


def latigo(d=0.5):
    """La punta de una cuerda que se suelta de golpe."""
    t = _t(d)
    zumba = _filtra(_azar(d, 17), 500, 3200) * np.exp(-((t - 0.1) / 0.07) ** 2)
    onda = _pico(zumba) * 0.8
    a = round(0.17 * HZ)
    onda[a:] += _pico(_filtra(_azar(d, 18), 1500, 9000))[: len(onda) - a] * np.exp(-t[: len(onda) - a] * 60) * 1.4
    return _bordes(_pico(onda), 0.005, 0.1)


def pasos(cuantos, cada=0.12, tono=1.0):
    """Cajas que corren: golpecitos de cartón."""
    onda = np.zeros(round((cuantos * cada + 0.3) * HZ))
    azar = np.random.default_rng(cuantos)
    for i in range(cuantos):
        g = golpe(tono * azar.uniform(0.9, 1.25), i) * azar.uniform(0.6, 1)
        a = round((i * cada + azar.uniform(0, 0.02)) * HZ)
        onda[a:a + len(g)] += g[: len(onda) - a]
    return _pico(onda)


def lumbre(d=4.0, semilla=0):
    """Un fuego pequeño que chisporrotea."""
    azar = np.random.default_rng(semilla)
    onda = _pico(_filtra(_azar(d, semilla), 90, 500)) * 0.25
    for _ in range(round(d * 9)):
        a = round(azar.uniform(0, d - 0.05) * HZ)
        n = round(azar.uniform(0.004, 0.02) * HZ)
        onda[a:a + n] += azar.standard_normal(n) * np.exp(-np.linspace(0, 6, n)) * azar.uniform(0.2, 0.9)
    return _bordes(_pico(onda), 0.3, 0.5)


def escape(d=3.0):
    """El aire que se va por un roto de la tela: silba, tiembla y se apaga."""
    t = _t(d)
    x = t / d
    f = (620 - 330 * x) * (1 + 0.12 * np.sin(2 * np.pi * (13 - 5 * x) * t))
    aire = _pico(_filtra(_azar(d, 23), 700, 4200))
    return _bordes((0.7 * np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / HZ)) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * t)) + aire) * (1 - x) ** 0.7 * 0.6, 0.02, 0.3)


def derrape(d=1.3):
    """La cesta que resbala por la nieve."""
    t = _t(d)
    return _bordes(_pico(_filtra(_azar(d, 27), 250, 3000)) * (1 - t / d) ** 0.8 * (0.8 + 0.2 * np.sin(2 * np.pi * 17 * t)), 0.02, 0.2)


def brillo(m=84, notas=(0, 4, 7, 12, 16)):
    """Un destello: campanitas muy seguidas hacia arriba."""
    onda = np.zeros(round((0.06 * len(notas) + 1.4) * HZ))
    for i, n in enumerate(notas):
        c = campana(m + n, 1.4, ((1, 1), (2.76, .3)))
        a = round(i * 0.06 * HZ)
        onda[a:a + len(c)] += c * (0.6 + 0.1 * i)
    return _pico(onda)


# Las voces. `src/musica/voces.json` dice quién habla, cuándo y qué; el juego lo lee para mover las bocas.
VOCES = json.loads((Path(__file__).resolve().parents[2] / "src" / "musica" / "voces.json").read_text())
# Tono de cada una, lo que dura una sílaba y cuánto más pequeña que una persona suena.
QUIEN = {"turquesa": (300, 0.13, 1.28), "amarilla": (470, 0.1, 1.5), "rosa": (365, 0.15, 1.3), "morada": (165, 0.17, 1.02)}
FORMANTES = {"a": (800, 1250, 2700), "e": (500, 1900, 2600), "i": (320, 2350, 3100), "o": (480, 880, 2600), "u": (340, 760, 2450)}
# Cómo sube o baja el tono a lo largo de la frase, y dentro de cada sílaba.
MODOS = {
    "alegre": (lambda x: 1.0 + 0.32 * np.sin(np.pi * x * 0.85), 0.16), "tierna": (lambda x: 1.1 - 0.16 * x, 0.08), "pregunta": (lambda x: 0.95 + 0.5 * x ** 2, 0.12), "susto": (lambda x: 1.6 - 0.25 * x, 0.3),
    "pena": (lambda x: 1.0 - 0.3 * x, -0.12), "enfado": (lambda x: 1.12 - 0.12 * x, -0.1), "orden": (lambda x: 1.0 + 0.28 * (x > 0.4), 0.1), "esfuerzo": (lambda x: 0.85 + 0.45 * x, 0.25),
}


def voz(quien, frase, modo, semilla=0):
    """Una frase sin palabras: cada vocal es una sílaba, con su boca que se abre y se cierra."""
    tono, silaba, talla = QUIEN[quien]
    curva, dentro = MODOS[modo]
    silaba *= 1.35 if modo in ("pena", "tierna") else 1
    n = len(frase)
    t = _t(silaba * n)
    x = t / (silaba * n)
    s = np.minimum(n - 1, (t / silaba).astype(int))
    u = t / silaba - s
    f0 = tono * curva(x) * (1 + dentro * np.sin(np.pi * u) + 0.012 * np.sin(2 * np.pi * 6.5 * t))
    fase = 2 * np.pi * np.cumsum(f0) / HZ
    # Las vocales pasan de una a otra sin salto.
    suave = np.ones(round(0.035 * HZ)) / round(0.035 * HZ)
    formas = [np.convolve(np.pad(np.array([FORMANTES[v][k] for v in frase], float)[s] * talla, len(suave), "edge"), suave, "same")[len(suave):-len(suave)] for k in range(3)]
    onda = np.zeros(len(t))
    for k in range(1, 26):
        f = fase * k
        peso = sum(g * np.exp(-(((k * f0) - forma) / (110 + forma * 0.09)) ** 2) for forma, g in zip(formas, (1, 0.7, 0.35)))
        onda += np.sin(f) * (peso + 0.05 / k) * (k * f0 < 11000)
    # Cada sílaba empieza con un golpecito de labios.
    boca = np.sin(np.pi * np.clip(u * 1.04, 0, 1)) ** 0.45
    labios = _filtra(_azar(len(t) / HZ, semilla)[: len(t)], 700, 2600)
    onda = onda * boca + labios / np.abs(labios).max() * 0.25 * np.exp(-u * 24)
    return _bordes(_pico(onda), 0.008, 0.04)


def hablan(ambiente, escena, volumen=0.17):
    """Las voces de una escena, cada una donde está su caja más o menos."""
    lado = {"morada": -0.45, "amarilla": 0.2, "rosa": -0.15, "turquesa": 0.1}
    for i, (t, quien, frase, modo) in enumerate(VOCES[escena]):
        ambiente.pon(t, voz(quien, frase, modo, i), volumen * (0.7 if modo in ("pena", "tierna") else 1), lado[quien], 0.25)
