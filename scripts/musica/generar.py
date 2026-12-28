"""Compone y graba la música del juego en `src/musica/` (séptima versión).

Necesita: apt install fluidsynth musescore-general-soundfont ffmpeg y
pip install mido numpy. Uso: python3 scripts/musica/generar.py [nombre…]

Todo va en Do mayor o La menor, como los efectos del juego, y gira alrededor de
un motivo de cuatro notas que suben como piezas que se apilan: Do, Mi, Sol, La.
Cada tema tiene dos pistas: la base y la que entra cuando la partida se anima.
"""
import sys
from pathlib import Path

from escenas import ESCENAS
from motor import *

DESTINO = Path(__file__).resolve().parents[2] / "src" / "musica"


def puerto():
    """De muelle: clarinete, acordeón, guitarra y contrabajo; olas, gaviotas, la campana de la boya y la sirena de un barco."""
    ac = "C Am F G C Em F G  F G Em Am F G C G  C Am F G Em Am F G".split()
    p = Pieza("puerto", 108, 24, swing=0.6, eco={"room-size": 0.35, "level": 0.35, "damp": 0.4, "width": 8})
    a = melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  E4:.5 G4:.5 A4:.5 C5:1.5 A4:1  C5:.5 A4:.5 G4:.5 A4:1.5 C5:1  D5:2 G4:1.5 G4:.5 "
                "C4:.5 E4:.5 G4:.5 A4:1.5 C5:1  E5:1.5 D5:.5 C5:1 G4:1  A4:.5 C5:.5 A4:.5 G4:1.5 E4:1  D4:3 -:1", 84, largo=32)
    b = melodia("A4:1 C5:.5 A4:.5 C5:1 D5:1  D5:1.5 C5:.5 A4:1 G4:1  G4:1 E4:.5 G4:.5 A4:1 G4:1  E4:1.5 G4:.5 A4:2 "
                "C5:1 A4:.5 C5:.5 D5:1 E5:1  G5:1.5 E5:.5 D5:1 C5:1  C5:3 -:1  -:1 G4:.5 A4:.5 G4:1 E4:1", 80, 32, largo=32)
    c = melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  E4:.5 G4:.5 A4:.5 C5:1.5 E5:1  F5:1 E5:.5 D5:.5 C5:1 A4:1  B4:.5 C5:.5 D5:1 G4:2 "
                "E5:1 D5:.5 B4:.5 G4:1 B4:1  C5:1.5 B4:.5 A4:2  A4:.5 C5:.5 D5:.5 E5:1.5 D5:1  G4:2 D5:1.5 -:.5", 82, 64, largo=32)
    p.toca(71, 98, 54, 45, a + c)
    p.toca(21, 70, 78, 45, b + tercera_abajo(c, -14))
    p.toca(9, 54, 86, 70, [(t, d, m + 12, v - 24) for t, d, m, v in b if t % 2 == 0], "extra")
    bajo, guitarra, pizz, cuerda, bat = [], [], [], [], []
    for n, x in enumerate(ac):
        t, tri, sig = n * 4, ACORDES[x], ACORDES[ac[(n + 1) % len(ac)]][0]
        r = cerca(tri[0], 40)
        bajo += [(t, 1.4, r, 92), (t + 1.5, .5, r, 66), (t + 2, 1.2, cerca(tri[2], 43), 84), (t + 3.5, .5, cerca(sig, 41) - (2 if sig else 1), 62)]
        voz = sorted(cerca(k, 60) for k in tri)
        for g in (1, 1.5, 3, 3.5):
            for j, m in enumerate([cerca(tri[0], 50)] * (g in (1, 3)) + voz):
                guitarra.append((t + g + j * .018, .42, m, 62 if g in (1, 3) else 48))
        for g, k in ((0, 0), (.5, 1), (1, 2), (2, 1), (2.5, 2), (3, 0)):
            pizz.append((t + g, .4, cerca(tri[k], 74), 58))
        cuerda += [(t, 4, m, 48) for m in voz]
        bat += [(t + g / 2, .2, 70, 52 if g % 2 else 34) for g in range(8)]
        bat += [(t, .2, 36, 60), (t + 2, .2, 36, 50), (t + 1, .2, 37, 46), (t + 3, .2, 37, 50)]
        if n % 4 == 3:
            bat += [(t + 3.5, .2, 76, 50), (t + 3, .2, 77, 46)]
    p.toca(32, 100, 64, 18, bajo)
    p.toca(24, 82, 44, 35, guitarra)
    p.toca(45, 70, 92, 55, pizz, "extra")
    p.toca(48, 60, 64, 70, cuerda, "extra")
    p.toca(0, 90, 64, 25, bat, "extra", tambor=True)
    amb = p.ambiente
    amb.ruido(180, 1500, lambda t: 0.35 + 0.65 * np.sin(np.pi * ((t * 8) % 1)) ** 2 * (0.75 + 0.25 * np.sin(2 * np.pi * t * 3)), 0.011)
    for compas, tono, lado, vol in ((3, 1.0, -.6, .032), (7.5, 1.12, .5, .024), (15, .94, .7, .03), (19.5, 1.06, -.3, .024)):
        amb.pon(p.seg(compas * 4 + .5), gaviota(tono), vol, lado, 0.7)
    for compas in (0, 8, 16):
        amb.pon(p.seg(compas * 4), campana(nota("G5")), .022, .4, 1.2)
    amb.pon(p.seg(7 * 4), sirena((nota("C3"), nota("G3")), 2.2), .035, -.4, 1.6)
    amb.pon(p.seg(23 * 4), sirena((nota("G2"), nota("D3")), 2.0), .032, -.5, 1.6)
    return p


def ciudad():
    """De paseo por la calle: trompeta con sordina, vibráfono, piano y escobillas; timbres de bici, bocinas y el tren que pasa."""
    ac = "C6 Am7 Dm7 G7 Em7 Am7 Dm7 G7  F7+ Em7 Dm7 C7+ F7+ Em7 Dm7 G7  C6 Am7 Dm7 G7 Em7 Am7 Dm7 G7".split()
    p = Pieza("ciudad", 116, 24, swing=0.64, eco={"room-size": 0.25, "level": 0.3, "damp": 0.5, "width": 8})
    a = "-:.5 C4:.5 E4:.5 G4:.5 A4:1.5 G4:.5 | E4:.5 G4:1 A4:.5 C5:1.5 -:.5 | D5:.5 C5:.5 A4:.5 F4:.5 A4:1.5 G4:.5 | B4:1 D5:.5 B4:.5 G4:1.5 -:.5 | "
    p.toca(59, 92, 56, 40, melodia(a + "-:.5 G4:.5 B4:.5 D5:.5 E5:1.5 D5:.5 | C5:.5 A4:1 G4:.5 A4:1.5 -:.5 | F4:.5 A4:.5 C5:.5 D5:.5 E5:.5 D5:.5 C5:.5 A4:.5 | G4:2 -:2", 86, largo=32)
           + melodia(a + "-:.5 G4:.5 B4:.5 D5:.5 G5:1.5 E5:.5 | D5:.5 C5:1 A4:.5 C5:1.5 -:.5 | F5:.5 E5:.5 D5:.5 C5:.5 A4:1 C5:1 | D5:1.5 B4:.5 G4:1 -:1", 88, 64, largo=32))
    vibra = melodia("A4:1.5 C5:.5 E5:1 D5:1 | B4:1.5 D5:.5 G4:2 | F4:.5 A4:.5 D5:1 C5:.5 A4:.5 F4:1 | E4:1 G4:1 C5:2 | "
                    "A4:.5 C5:.5 E5:1 F5:.5 E5:.5 C5:1 | D5:1.5 B4:.5 G4:2 | D5:.5 C5:.5 A4:.5 F4:.5 D5:1 A4:1 | B4:1 D5:1 G5:1.5 -:.5", 84, 32, largo=32)
    p.toca(11, 100, 76, 50, vibra)
    bajo, piano, saxo, bat = [], [], [], []
    for n, x in enumerate(ac):
        t, tri, sig = n * 4, ACORDES[x], ACORDES[ac[(n + 1) % len(ac)]][0]
        r, s = cerca(tri[0], 40), cerca(sig, 40)
        bajo += [(t, .95, r, 92), (t + 1, .95, cerca(tri[1], r + 4), 80), (t + 2, .95, cerca(tri[2], r + 6), 86), (t + 3, .9, s + (2 if s < r + 3 else -1 if s % 12 in (0, 5) else -2), 80)]
        voz = sorted(cerca(k, 63) for k in tri)
        for g, d, v in ((.5, .4, 54), (2, .3, 48), (3.5, .45, 58)) if n % 2 == 0 else ((0, .6, 52), (1.5, .4, 56), (3, .3, 46)):
            piano += [(t + g, d, m, v) for m in voz]
        saxo += [(t + 1.5, .4, m - 0, 62) for m in voz] + [(t + 2, 1.6, m, 56) for m in voz] if n % 2 else []
        bat += [(t, .2, 51, 62), (t + 1, .2, 51, 70), (t + 1.5, .2, 51, 46), (t + 2, .2, 51, 62), (t + 3, .2, 51, 70), (t + 3.5, .2, 51, 46)]
        bat += [(t + 1, .2, 44, 66), (t + 3, .2, 44, 66), (t, .2, 36, 54), (t + 2.5, .2, 36, 44), (t + 1, .3, 38, 44), (t + 3, .3, 38, 48)]
        if n % 8 == 7:
            bat += [(t + 2 + g / 2, .2, m, 62) for g, m in enumerate((50, 48, 47, 43))]
    p.toca(32, 104, 60, 15, bajo)
    p.toca(0, 84, 40, 30, piano)
    p.toca(66, 56, 84, 40, saxo, "extra")
    p.toca(40, 104, 64, 20, bat, "extra", tambor=True)
    # Chasquidos de dedos en 2 y 4 también en la base: el paseo no pierde el paso.
    p.toca(40, 60, 70, 40, [(n * 4 + g, .1, 39, 40) for n in range(24) for g in (1, 3)], tambor=True)
    amb = p.ambiente
    amb.ruido(70, 420, lambda t: 0.6 + 0.4 * np.sin(2 * np.pi * t * 5) * np.sin(2 * np.pi * t * 2), 0.010)
    for compas, lado, m in ((3.5, .7, 88), (15.5, -.6, 91), (20, .2, 88)):
        amb.pon(p.seg(compas * 4), timbre_bici(m), .014, lado, 0.4)
    for compas, lado, notas in ((7.25, -.7, ("C4", "E4")), (12, .8, ("G4", "C5")), (23.25, .5, ("D4", "G4"))):
        amb.pon(p.seg(compas * 4), claxon([nota(k) for k in notas]), .016, lado, 0.9)
    amb.pon(p.seg(8 * 4), tren(p.seg(16), p.seg(1)), .05, -.2, 0.5)
    return p


def nubes():
    """Un vals que flota: flauta, arpa, celesta y cuerdas; viento, campanillas y pájaros."""
    ac = "C7+ Em F C Am Em F Gs  F G Em Am Dm F Gs G  C7+ Em F C Am Em F G".split()
    p = Pieza("nubes", 100, 24, pulsos=3, eco={"room-size": 0.75, "level": 0.6, "damp": 0.25, "width": 25})
    a = melodia("C5:1 E5:1 G5:1 | B5:2 G5:1 | A5:1.5 G5:.5 E5:1 | G5:3 | E5:1 G5:1 A5:1 | B5:1.5 A5:.5 G5:1 | A5:1 C6:1 A5:1 | G5:3", 78, largo=24)
    b = melodia("A5:2 C6:1 | B5:1.5 A5:.5 G5:1 | E5:1 G5:1 B5:1 | A5:3 | F5:1 A5:1 D6:1 | C6:1.5 A5:.5 F5:1 | G5:1 A5:1 C6:1 | D6:2 -:1", 78, 24, largo=24)
    c = melodia("C5:1 E5:1 G5:1 | B5:1 D6:1 B5:1 | C6:1.5 A5:.5 F5:1 | E5:1 G5:2 | A5:1 C6:1 E6:1 | D6:1.5 B5:.5 G5:1 | A5:1 G5:1 E5:1 | D5:2 -:1", 78, 48, largo=24)
    p.toca(73, 92, 56, 75, a + c)
    p.toca(10, 118, 78, 70, [(t, d, m, v + 22) for t, d, m, v in b] + [(t, d, m, v - 26) for t, d, m, v in c])
    p.toca(71, 74, 50, 75, [(t, d, m - 12, v - 6) for t, d, m, v in b])
    arpa, cuerda, grave, celesta, coro, suave = [], [], [], [], [], []
    for n, x in enumerate(ac):
        t, tri = n * 3, ACORDES[x]
        notas = [cerca(tri[0], 48), cerca(tri[2], 54), cerca(tri[1], 60), cerca(tri[0], 65), cerca(tri[2], 67), cerca(tri[1], 72)]
        arpa += [(t + g * .5, 2, m, 66 - 4 * g) for g, m in enumerate(notas)]
        voz = sorted(cerca(k, 62) for k in tri)
        cuerda += [(t, 3.1, m, 48) for m in voz]
        grave.append((t, 2.6, cerca(tri[0], 41), 66))
        celesta += [(t + g, .8, cerca(tri[k], 86), 50 - 4 * g) for g, k in ((0, 1), (.5, 2), (1.5, 0), (2, 2))]
        coro += [(t, 3.1, m, 52) for m in (cerca(tri[0], 66), cerca(tri[1], 70))]
        suave += [(t + 1, .2, 70, 36), (t + 2, .2, 70, 30), (t, .3, 81, 34)]
    p.toca(46, 92, 44, 70, arpa)
    p.toca(48, 64, 64, 90, cuerda)
    p.toca(32, 78, 64, 40, grave)
    p.toca(8, 70, 88, 85, celesta, "extra")
    p.toca(53, 62, 60, 100, coro, "extra")
    p.toca(45, 60, 40, 60, [(n * 3 + g, .4, cerca(ACORDES[x][k], 67), 56) for n, x in enumerate(ac) for g, k in ((1, 1), (2, 2))], "extra")
    p.toca(0, 60, 72, 70, suave, "extra", tambor=True)
    amb = p.ambiente
    amb.ruido(250, 1100, lambda t: 0.45 + 0.55 * np.sin(np.pi * ((t * 3) % 1)) ** 2, 0.012)
    for i, (compas, lado) in enumerate(((2, -.7), (10, .6), (18, .2))):
        amb.pon(p.seg(compas * 3), silbido(4.5, 420, 760, i), .010, lado, 1.0)
    azar = np.random.default_rng(11)
    for compas in (3, 7, 15, 23):
        for i in range(7):
            amb.pon(p.seg(compas * 3) + i * .13 + azar.uniform(0, .08), campana(nota(azar.choice(["C6", "D6", "E6", "G6", "A6", "C7"])), 1.6, ((1, 1), (2.76, .3), (5.4, .1))), .009, azar.uniform(-.8, .8), 1.4)
    for i, (compas, lado) in enumerate(((5.3, .8), (6, -.4), (13.4, -.8), (21.2, .5))):
        amb.pon(p.seg(compas * 3), pajaro(i), .014, lado, 0.8)
    return p


def glaciar():
    """Amplio y frío: oboe, trompa, violín, celesta y arpa; viento que silba, hielo que cruje y gotas."""
    ac = "Am F C G Am Em F G  F G Em Am F G Am Am  Dm Am F C Dm F G G".split()
    p = Pieza("glaciar", 84, 24, eco={"room-size": 0.8, "level": 0.6, "damp": 0.25, "width": 25})
    a = melodia("C4:1 E4:1 G4:2  A4:3 G4:1  E4:1 G4:1 C5:2  D5:3 -:1  C5:1 A4:1 E4:2  G4:3 E4:1  A4:1 C5:1 A4:2  G4:3 -:1", 76, largo=32)
    b = melodia("A4:1 C5:1 D5:2  D5:1 C5:1 A4:2  G4:2 E4:1 G4:1  A4:3 -:1  C5:1 D5:1 E5:2  D5:2 G4:2  A4:4  -:4", 82, 32, largo=32)
    c = melodia("D5:2 F5:1 E5:1  C5:3 A4:1  C5:1 A4:1 F4:2  G4:3 E4:1  F4:1 A4:1 D5:2  C5:2 A4:2  G4:2 A4:1 B4:1  D5:3 -:1", 78, 64, largo=32)
    p.toca(68, 88, 58, 85, a)
    p.toca(60, 82, 72, 95, [(t, d, m - 12, v) for t, d, m, v in b])
    p.toca(40, 66, 50, 90, b + c)
    p.toca(42, 62, 80, 90, tercera_abajo([(t, d, m - 12, v) for t, d, m, v in c], -6))
    celesta, arpa, cuerda, grave, coro, bat = [], [], [], [], [], []
    for n, x in enumerate(ac):
        t, tri = n * 4, ACORDES[x]
        alto = sorted(cerca(k, 79) for k in tri)
        celesta += [(t + g / 2, .9, alto[k], 54 if g % 4 == 0 else 40) for g, k in enumerate((0, 1, 2, 1, 0, 2, 1, 2))]
        arpa += [(t + g, 2.2, m, 66 - 5 * g) for g, m in enumerate((cerca(tri[0], 48), cerca(tri[2], 53), cerca(tri[0], 60), cerca(tri[1], 64)))]
        cuerda += [(t, 4.1, m, 48 if n < 8 else 58) for m in sorted(cerca(k, 62) for k in tri)]
        grave.append((t, 4, cerca(tri[0], 38), 64))
        coro += [(t, 4.1, m, 52) for m in (cerca(tri[0], 67), cerca(tri[1], 71))]
        bat += [(t + g, .2, 83, 42 if g % 2 else 30) for g in range(4)] + [(t, .4, 41, 40), (t + 2.5, .4, 41, 30)]
    p.toca(8, 80, 82, 80, celesta)
    p.toca(46, 84, 42, 70, arpa)
    p.toca(49, 74, 64, 90, cuerda)
    p.toca(43, 80, 64, 50, grave)
    p.toca(52, 66, 64, 100, coro, "extra")
    p.toca(47, 84, 64, 80, [(n * 4 + g, 1, cerca(ACORDES[x][0], 43), v) for n, x in enumerate(ac) for g, v in ((0, 62), (3, 40), (3.5, 46))], "extra")
    p.toca(14, 58, 90, 90, [(n * 4, 3, cerca(ACORDES[x][2], 74), 54) for n, x in enumerate(ac) if n % 2 == 0], "extra")
    p.toca(0, 74, 74, 70, bat, "extra", tambor=True)
    amb = p.ambiente
    amb.ruido(300, 900, lambda t: 0.4 + 0.6 * np.sin(np.pi * ((t * 4) % 1)) ** 2, 0.010)
    for i, (compas, lado) in enumerate(((1, -.6), (7, .7), (14, -.2), (20, .5))):
        amb.pon(p.seg(compas * 4), silbido(6, 380, 660 + 40 * i, i + 20), .016, lado, 1.6)
    for i, (compas, lado) in enumerate(((3.75, .7), (4, .3), (11.8, -.8), (15.5, .4), (15.8, -.2), (22.7, -.5))):
        amb.pon(p.seg(compas * 4), hielo(i), .040, lado, 2.2)
    for i, compas in enumerate((2.5, 6.25, 9.5, 13.25, 17.5, 21.25)):
        amb.pon(p.seg(compas * 4), gota(nota(("G5", "C6", "E6", "A5", "D6", "G5")[i])), .022, (-1) ** i * .5, 1.8)
    return p


PIEZAS = {f.__name__: f for f in (puerto, ciudad, nubes, glaciar)} | ESCENAS

if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre in sys.argv[1:] or PIEZAS:
        PIEZAS[nombre]().exporta(DESTINO)
