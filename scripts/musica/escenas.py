"""La música de las escenas de la historia, medida al compás de cada una.

A 96 pulsos por minuto un compás dura 2,5 segundos. Los golpes importantes
(chapuzones, cajas que se apilan) caen en un pulso; `src/juego/historia.ts` usa
esos mismos segundos: si se cambia uno, se cambia el otro.
"""
from motor import *

PULSO_S = 0.625


def _pieza(nombre, compases, sala=0.55):
    return Pieza(nombre, 96, compases, bucle=False, cola=3.0, eco={"room-size": sala, "level": 0.5, "damp": 0.3, "width": 18})


def _acorde(compas, acorde, centro, v):
    """Las notas de un acorde, un compás entero."""
    return [(compas * 4, 4, m, v) for m in sorted(cerca(k, centro) for k in ACORDES[acorde])]


def _colchon(p, acordes, programa=48, volumen=74, v=54, centro=60, eco=80):
    notas = []
    for c, (x, fuerza) in enumerate(acordes):
        if x:
            notas += _acorde(c, x, centro, v + fuerza)
    p.toca(programa, volumen, 64, eco, notas)
    p.toca(43, volumen, 64, 45, [(c * 4, 4, cerca(ACORDES[x][0], 38), v + 6 + f) for c, (x, f) in enumerate(acordes) if x])


def _apilar(p, compas, notas=("C5", "E5", "G5", "A5"), desde=0, paso=1):
    """Cada caja que se coloca: madera, pizzicato y una nota más alta del motivo."""
    t = [compas * 4 + desde + paso * i for i in range(len(notas))]
    p.toca(45, 112, 70, 45, [(a, .4, nota(n) - o, 96) for a, n in zip(t, notas) for o in (0, 12)])
    p.toca(9, 78, 84, 70, [(a, 1, nota(n) + 12, 78) for a, n in zip(t, notas)])
    p.toca(0, 112, 64, 30, [(a, .2, k, 88) for a in t for k in (76, 36)], tambor=True)


def _final(p, compas, acorde="C", brillo=True):
    raiz = cerca(ACORDES[acorde][0], 72)
    p.toca(46, 100, 50, 75, [(compas * 4 + i * .25, 3, m, 78 - 3 * i) for i, m in enumerate(sorted(cerca(k, c) for c in (54, 66, 78) for k in ACORDES[acorde]))])
    if brillo:
        p.toca(14, 78, 80, 80, [(compas * 4, 4, raiz, 70), (compas * 4 + 1, 3, raiz + 7, 56)])
    p.toca(0, 70, 64, 60, [(compas * 4, 2, 49, 46)], tambor=True)


def historia_puerto():
    """8 compases, 20 s: la grúa (0), la caída (5, agua en 7), sola en el agua (7,5), las amigas se apilan (12,5) y el abrazo (17,5)."""
    p = _pieza("historia-puerto", 8, 0.4)
    p.toca(21, 84, 78, 45, melodia("E4:1 G4:1 C5:2  A4:1 G4:1 B4:2", 74, largo=8))
    p.toca(71, 100, 54, 50, melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  A4:.5 C5:.5 D5:1.5 E5:1.5", 84, largo=8)
           + melodia("-:.5 A3:1 C4:1 E4:1.5  D4:1 C4:1 A3:2", 70, 12, largo=8)
           + melodia("C5:1 E5:1 G5:2", 88, 28, largo=4))
    p.toca(24, 86, 44, 35, [(c * 4 + g, .5, m, 60) for c, x in ((0, "C"), (1, "F"), (5, "F"), (6, "G")) for g in (0, 1, 2, 3) for m in sorted(cerca(k, 57) for k in ACORDES[x])])
    # La caída: el cable tiembla y la caja baja de nota en nota hasta el agua.
    p.toca(44, 90, 64, 60, [(8, 3, m, 62) for m in (62, 65, 69)])
    p.toca(13, 100, 70, 40, [(9.5 + i * .2, .2, m, 96 - 3 * i) for i, m in enumerate((84, 81, 79, 76, 72, 69, 67, 64, 60))])
    p.toca(47, 110, 64, 60, [(11.2, 1.5, 36, 96)])
    p.toca(8, 78, 84, 85, [(12 + g, 1.4, nota(n), 50) for g, n in ((0, "E6"), (1.5, "C6"), (3, "A5"), (4, "F6"), (5.5, "C6"), (7, "A5"))])
    _colchon(p, [("C", -8), ("F", -6), (None, 0), ("Am", -10), ("F", -10), ("F", 0), ("G", 8), ("C", 14)])
    _apilar(p, 5)
    p.toca(45, 80, 60, 50, [(24 + g * .5, .4, m, 62 + 4 * g) for g, m in enumerate((67, 71, 74, 71, 74, 79, 83, 86))])
    _final(p, 7)
    a = p.ambiente
    a.ruido(180, 1500, lambda t: 0.5 + 0.5 * np.sin(np.pi * ((t * 5) % 1)) ** 2, 0.010)
    a.pon(1.2, gaviota(), .03, -.5, .7)
    a.pon(7.0, chapuzon(), .11, .1, .5)
    a.pon(17.6, gaviota(1.1, 2), .025, .6, .7)
    return p


def historia_ciudad():
    """6 compases, 15 s: el tranvía (0), ninguna puerta es la suya (5) y la torre en la azotea (10)."""
    p = _pieza("historia-ciudad", 6, 0.3)
    p.toca(32, 110, 62, 20, [(c * 4 + g, .9, m, 88) for c, linea in enumerate(((36, 40, 43, 45), (45, 43, 40, 43), (38, 41, 45, 41), (43, 41, 38, 43), (41, 45, 48, 47), (36, 43, 48, 36))) for g, m in enumerate(linea)])
    p.toca(0, 86, 42, 35, [(c * 4 + g, .4, m, 60) for c, x in enumerate(("C6", "Am7", "Dm7", "G7", "F7+")) for g in (.66, 2, 3.66) for m in sorted(cerca(k, 62) for k in ACORDES[x])])
    p.toca(59, 104, 56, 45, melodia("-:.66 C4:.67 E4:.67 G4:.5 A4:1.5  G4:.66 A4:.34 C5:1 E5:2", 86)
           + melodia("D5:1 A4:1 F4:2  D5:1 B4:1 G4:2", 78, 8, largo=8) + melodia("C5:.66 E5:.34 G5:3", 92, 20))
    p.toca(11, 96, 80, 60, melodia("-:2 C5:.66 A4:1.34  -:2 B4:.66 G4:1.34", 74, 8))
    p.toca(40, 100, 64, 25, [(c * 4 + g, .2, k, v) for c in range(5) for g, k, v in ((0, 51, 60), (1, 51, 68), (1.66, 51, 44), (2, 51, 60), (3, 51, 68), (3.66, 51, 44), (1, 38, 46), (3, 38, 46))], tambor=True)
    _apilar(p, 4, ("C5", "D5", "F5", "G5", "A5"), 0, .75)
    _colchon(p, [(None, 0)] * 4 + [("F", 0), ("C", 10)])
    _final(p, 5, "C6")
    a = p.ambiente
    a.ruido(70, 420, lambda t: 0.7 + 0.3 * np.sin(2 * np.pi * t * 3), 0.009)
    a.pon(0.6, timbre_bici(88), .02, .5, .4)
    a.pon(0, tren(5, PULSO_S), .05, -.2, .4)
    a.pon(4.4, claxon((60, 64)), .02, -.6, .8)
    return p


def historia_nubes():
    """6 compases, 15 s: por encima de las nubes (0), el viento se lleva la pegatina (5; la atrapan en 9,375) y el globo (10)."""
    p = _pieza("historia-nubes", 6, 0.75)
    p.toca(73, 104, 56, 75, melodia("C5:1 E5:1 G5:1 A5:1  B5:2 G5:2", 80, largo=8) + melodia("A5:1 C6:1 D6:2  E6:1 D6:1 C6:2", 84, 16, largo=8))
    p.toca(46, 100, 44, 70, [(c * 4 + g * .5, 2, m, 66) for c, x in enumerate(("C7+", "Em", None, None, "F", "C")) if x for g, m in enumerate(sorted(cerca(k, z) for z in (50, 62, 74) for k in ACORDES[x])[:8])])
    # La pegatina revolotea: escalas rápidas que suben y bajan, y el salto de quien la atrapa.
    p.toca(8, 100, 80, 70, [(8 + i * .25, .3, m, 66 + (i % 4 == 0) * 10) for i, m in enumerate((76, 77, 79, 81, 83, 84, 86, 88, 86, 84, 83, 81, 84, 86, 88, 89, 91, 89, 88, 86, 88, 89, 91, 93))])
    p.toca(45, 100, 60, 45, [(8 + g, .4, m, 80) for g, m in enumerate((53, 60, 53, 62, 55, 62, 55))])
    p.toca(14, 90, 70, 80, [(15, 3, 79, 84), (15, 3, 72, 74)])
    p.toca(10, 88, 80, 70, melodia("C6:.5 E6:.5 G6:.5 A6:.5 G6:1 E6:1", 80, 20, largo=4))
    _colchon(p, [("C7+", 0), ("Em", 0), ("F", 6), ("G", 10), ("F", 6), ("C", 8)])
    _final(p, 5)
    a = p.ambiente
    a.ruido(250, 1100, lambda t: 0.4 + 0.6 * np.exp(-((t - .38) / .13) ** 2), 0.016)
    a.pon(4.6, silbido(4.2, 420, 980, 3), .035, -.3, .8)
    a.pon(1.8, pajaro(2), .02, .6, .8)
    return p


def historia_glaciar():
    """6 compases, 15 s: el tobogán de hielo (0, frenan en 4,375), las cajas dormidas (5) y el despertar (10; el hielo cruje en 11,25)."""
    p = _pieza("historia-glaciar", 6, 0.8)
    p.toca(8, 104, 80, 75, [(i * .25, .3, 96 - m, 76) for i, m in enumerate((0, 1, 3, 5, 3, 5, 7, 8, 7, 8, 10, 12, 10, 12, 13, 15, 13, 15, 17, 19, 17, 19, 20, 22, 24, 24, 24))])
    p.toca(45, 104, 60, 45, [(g * .5, .3, cerca(ACORDES["C" if g < 8 else "G"][(0, 2, 1, 2)[g % 4]], 58), 78) for g in range(14)])
    p.toca(47, 100, 64, 60, [(7, 1.5, 43, 90)])
    p.toca(68, 88, 58, 85, melodia("-:1 A4:1 C5:1 E5:1  D5:1.5 C5:.5 A4:2", 66, 8, largo=8))
    p.toca(14, 70, 84, 90, [(8, 3, 76, 50), (11, 1, 81, 44), (12, 3, 77, 50), (14, 2, 72, 44)])
    p.toca(52, 84, 64, 100, [(c * 4, 4, m, v) for c, x, v in ((2, "Am", 46), (3, "F", 48), (4, "F", 62), (5, "C", 74)) for m in sorted(cerca(k, 66) for k in ACORDES[x])])
    _colchon(p, [("C", -4), ("G", -4), ("Am", -10), ("F", -8), ("G", 6), ("C", 14)], 49)
    p.toca(60, 100, 70, 85, melodia("G3:1 A3:1 B3:1 D4:1  C4:1 E4:1 G4:2", 86, 16, largo=8))
    _apilar(p, 4, ("G5", "A5", "D6"), 2, .5)
    _final(p, 5)
    a = p.ambiente
    a.ruido(300, 900, lambda t: 0.6 + 0.4 * np.sin(2 * np.pi * t * 2), 0.010)
    a.pon(5, silbido(4.5, 380, 640, 21), .02, .4, 1.6)
    for t, i in ((11.25, 1), (11.45, 4), (11.7, 2)):
        a.pon(t, hielo(i), .07, (-.5, .2, .6)[i % 3], 1.6)
    return p


def historia_final():
    """7 compases, 17,5 s: la aurora (0), dos pegatinas que encajan (5; en 8,75) y el camino a lo lejos (10). Acaba sin cerrar: continuará."""
    p = _pieza("historia-final", 7, 0.8)
    p.toca(49, 86, 64, 90, [(c * 4, 4.1, m, v) for c, (x, v) in enumerate((("Am", 48), ("F", 52), ("C", 50), ("G", 58), ("F", 72), ("G", 78), ("Gs", 70))) for m in sorted(cerca(k, 62) for k in ACORDES[x])])
    p.toca(43, 90, 64, 50, [(c * 4, 4, m, 74) for c, m in enumerate((33, 41, 36, 43, 41, 43, 43))])
    p.toca(40, 92, 50, 85, melodia("A4:1 C5:1 E5:2  F5:1 E5:1 C5:2", 72, largo=8) + melodia("A5:1 C6:1 D6:2  B5:1 D6:1 G5:2", 84, 16, largo=8))
    p.toca(8, 92, 82, 80, [(8 + g * .5, .9, m, 60) for g, m in enumerate((72, 76, 79, 81, 79, 76, 79, 84, 74, 79, 83, 86))])
    p.toca(14, 96, 70, 85, [(14, 4, 79, 84), (14, 4, 86, 70)])
    p.toca(60, 108, 74, 85, melodia("C4:.5 E4:.5 G4:.5 A4:2.5  B4:1 A4:1 G4:2", 90, 16, largo=8))
    p.toca(47, 104, 64, 70, [(16 + g, .8, 41 if g < 4 else 43, 60 + 4 * g) for g in range(8)])
    p.toca(0, 90, 64, 40, [(16 + g * .5, .2, 70, 44 + 2 * g) for g in range(16)] + [(16, 2, 49, 60)], tambor=True)
    # Las cuatro notas del motivo, solas, y la última se queda en el aire.
    p.toca(73, 100, 56, 90, melodia("C5:.75 E5:.75 G5:.75 A5:1.75", 78, 24, largo=4))
    p.toca(46, 92, 44, 80, [(24 + i * .3, 3, m, 66) for i, m in enumerate((43, 50, 55, 60, 62, 67, 72, 74))])
    a = p.ambiente
    a.ruido(300, 900, lambda t: 0.5 + 0.5 * np.sin(np.pi * t) ** 2, 0.010)
    a.pon(0.5, silbido(4.5, 420, 700, 9), .02, -.5, 1.6)
    return p


ESCENAS = {f.__name__.replace("_", "-"): f for f in (historia_puerto, historia_ciudad, historia_nubes, historia_glaciar, historia_final)}
