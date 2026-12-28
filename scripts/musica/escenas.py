"""La música de las escenas de la historia, medida al compás de cada una.

A 96 pulsos por minuto un compás dura 2,5 segundos. Los golpes importantes
(chapuzones, cajas que se apilan) caen en un pulso; `src/juego/escenas.ts` usa
esos mismos segundos: si se cambia uno, se cambia el otro. Lo que pasa en cada
escena está en `docs/diseno/historia.md`; las voces, en `src/musica/voces.json`.
"""
from motor import *
from sonidos import *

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


def _guitarra(p, acordes, volumen=84, v=58, programa=24):
    """Un acorde por pulso y compás; `None`, silencio."""
    p.toca(programa, volumen, 44, 35, [(c * 4 + g, .5, m, v) for c, x in enumerate(acordes) if x for g in range(4) for m in sorted(cerca(k, 57) for k in ACORDES[x])])


def _persigue(p, desde, compases, acordes, v=84):
    """La persecución: contrabajo que anda y escobillas. Suena siempre que van detrás de la gaviota."""
    bajo = []
    for i in range(compases):
        x = ACORDES[acordes[i % len(acordes)]]
        r = cerca(x[0], 40)
        bajo += [((desde + i) * 4 + g, .9, m, v) for g, m in enumerate((r, cerca(x[1], r + 4), cerca(x[2], r + 6), cerca(x[1], r + 4)))]
    p.toca(32, 110, 62, 20, bajo)
    p.toca(40, 100, 64, 25, [((desde + c) * 4 + g, .2, k, w) for c in range(compases) for g, k, w in ((0, 51, 58), (1, 51, 66), (1.66, 51, 42), (2, 51, 58), (3, 51, 66), (3.66, 51, 42), (1, 38, 46), (3, 38, 46))], tambor=True)


GAVIOTA = "G5:.34 E6:.66 D6:.5 B5:.5"  # Su motivo, en flautín: se oye cada vez que manda ella.


def _gaviota(p, *pulsos, v=80, octava=0):
    p.toca(72, 92, 80, 55, [n for t in pulsos for n in melodia(GAVIOTA, v, t, octava)])


def _torre(a, *segundos):
    """Cajas que se apilan: salto, golpe y cada una un poco más aguda."""
    for i, t in enumerate(segundos):
        a.pon(t - .32, salto(0.8 + .14 * i), .05, -.2 + .1 * i)
        a.pon(t, golpe(0.85 + .16 * i, i), .24, -.1 + .1 * i, .15)


def historia_puerto():
    """9 compases, 22,5 s: su etiqueta (0), la gaviota se la quita (5), al agua (6,4), la torre (10 a 12,5) y el tranvía (18,1)."""
    p = _pieza("historia-puerto", 9, 0.4)
    p.toca(21, 84, 78, 45, melodia("E4:1 G4:1 C5:2  A4:1 G4:1 E4:2", 72, largo=8))
    p.toca(71, 100, 54, 50, melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  E4:.5 G4:.5 A4:.5 C5:1.5 -:1", 82, largo=8))
    p.toca(8, 84, 80, 70, melodia("C5:.5 E5:.5 G5:.5 A5:1.5 G5:1", 62, 2, 1, largo=4))
    _guitarra(p, ("C", "F"))
    _gaviota(p, 7, 12.5, 24.5)
    p.toca(44, 92, 64, 50, [(7, 1.2, m, 74) for m in (62, 65, 69)] + [(8, 2, m, 82) for m in (62, 65, 68)])
    p.toca(47, 110, 64, 60, [(8, 1, 38, 92), (10.24, 1.5, 36, 100)])
    p.toca(13, 100, 70, 40, [(8.8 + i * .16, .15, m, 92) for i, m in enumerate((84, 81, 79, 76, 72, 69, 67, 64, 60))])
    _colchon(p, [(None, 0), (None, 0), (None, 0), ("Am", -6), ("F", 0), ("C", 8), ("F", 0), ("G", 0), ("C", 10)])
    _apilar(p, 4)
    _final(p, 5, "C", False)
    p.toca(71, 100, 54, 50, melodia("A4:1 C5:1 E5:1.5 -:.5  D5:.5 E5:.5 G5:1 A5:1.5 -:.5  G5:1 E5:1 C5:2", 84, 24, largo=12))
    _persigue(p, 7, 2, ("G", "C"))
    a = p.ambiente
    a.ruido(140, 1200, lambda t: 0.5 + 0.5 * np.sin(np.pi * ((t * 5) % 1)) ** 2, 0.013)
    for t in (0, 5.5, 11, 16.5):
        a.cruza(t, grabado(122, 60, 6), .07, -.5, .4)
    a.pon(1.9, campana(nota("G5")), .03, .5, 1.2)
    a.pon(3.9, gaviota(1.0, 2), .12, .8, .7)
    a.cruza(4.3, aleteo(6), .12, .9, .1)
    a.pon(5.0, papel(.4), .2, .1)
    a.cruza(5.25, llamada(1.05, 5), .13, .2, .8)
    a.pon(5.75, salto(1.1), .06, .2)
    a.pon(6.4, chapuzon(), .14, .4, .5)
    a.pon(8.6, llamada(1.0, 6), .11, .7, .8)
    _torre(a, 10, 10.625, 11.25)
    a.pon(11.45, rafaga(.35, 3, 500, 3000), .1, .3)
    a.pon(11.75, cuerda(.35), .06, .4)
    a.pon(11.97, chapuzon(), .07, .5, .4)
    _torre(a, 12.5)
    a.pon(15.2, gaviota(1.0, 3), .06, .8, 1.6)
    a.pon(17.9, tranvia(), .13, -.8, .4)
    a.cruza(18.0, tren(4.5, PULSO_S), .12, -.9, .9)
    a.pon(18.75, frenazo(.35), .02, -.1)
    for i, t in enumerate((19.375, 19.7, 20.0, 20.3)):
        a.pon(t, golpe(1.1 + .1 * i, i + 5), .12, -.2 + .1 * i)
    a.pon(20.6, tranvia(3), .11, .2, .4)
    hablan(a, "puerto")
    return p


def historia_ciudad():
    """8 compases, 20 s: en tranvía (0), la torre (6,25 a 8,125), la gaviota se escapa (10) y el globo (12,5; despega en 17,5)."""
    p = _pieza("historia-ciudad", 8, 0.3)
    _persigue(p, 0, 2, ("C6", "Am7"), 88)
    p.toca(0, 86, 42, 35, [(c * 4 + g, .4, m, 60) for c, x in enumerate(("C6", "Am7")) for g in (.66, 2, 3.66) for m in sorted(cerca(k, 62) for k in ACORDES[x])])
    p.toca(59, 104, 56, 45, melodia("-:.66 C4:.67 E4:.67 G4:.5 A4:1.5  G4:.66 A4:.34 C5:1 E5:2", 84, largo=8))
    _gaviota(p, 5, 13.8, 16)
    p.toca(45, 100, 60, 40, [(8 + g * .5, .4, m, 66 + 2 * g) for g, m in enumerate((48, 55, 50, 57, 52, 59, 53, 60, 55, 62, 57, 64, 59, 66))])
    _apilar(p, 2, ("C5", "D5", "E5", "G5"), 2)
    p.toca(13, 100, 70, 40, [(16.6 + i * .16, .15, m, 88) for i, m in enumerate((86, 83, 79, 76, 72, 69, 65, 62))])
    p.toca(47, 104, 64, 60, [(17.8, 1.4, 38, 90)])
    _colchon(p, [(None, 0)] * 4 + [("F", -10), ("Am", -10), ("F", 4), ("C", 14)], v=52)
    p.toca(66, 90, 60, 60, melodia("E4:1.5 D4:.5 C4:1 -:1", 72, 20, largo=4))
    p.toca(59, 100, 56, 50, melodia("A4:.5 C5:.5 D5:.5 E5:1.5 -:1  G5:1 A5:1 C6:2", 84, 24, largo=8))
    _final(p, 7, "C6")
    a = p.ambiente
    a.ruido(70, 420, lambda t: 0.7 + 0.3 * np.sin(2 * np.pi * t * 3), 0.014)
    a.cruza(0, tren(5.2, PULSO_S), .14, -.2, .2)
    a.pon(0.2, tranvia(3), .11, -.3, .4)
    a.pon(1.9, claxon((60, 64)), .07, .7, .5)
    a.cruza(2.2, coche(2.6), .12, .9, -.9)
    a.pon(3.2, gaviota(1.0, 2), .09, .8, .7)
    a.pon(4.7, frenazo(.4), .03, 0)
    a.cruza(6.8, coche(3, .85, 3), .07, -.9, .9)
    a.pon(8.55, gaviota(1.15, 2), .07, .3, .7)
    _torre(a, 6.25, 6.875, 7.5, 8.125)
    for t in (8.9, 9.3):
        a.pon(t, cuerda(.5, int(t * 10)), .07, 0)
    a.pon(9.7, papel(.2, 3), .08, .1)
    a.pon(10.0, llamada(1.1, 6), .14, .3, .8)
    a.cruza(10.0, aleteo(10), .12, .1, .8)
    for i, t in enumerate((11.0, 11.15, 11.32, 11.5)):
        a.pon(t, golpe(.8 + .15 * i, i + 3), .2, -.4 + .25 * i, .2)
    a.pon(12.9, gaviota(1.0, 3), .035, .3, 2.0)
    a.pon(14.6, rafaga(1.2, 6), .04, .4)
    for i, t in enumerate((15, 15.375, 15.75, 16.125)):
        a.pon(t - .3, salto(.8 + .12 * i), .05, .2)
        a.pon(t, golpe(1 + .12 * i, i + 9), .14, .3)
    a.pon(16.8, papel(.15, 7), .1, .5)
    a.pon(17.0, cuerda(.5, 8), .07, .5)
    a.pon(17.4, quemador(1.6), .14, .3, .2)
    a.pon(19.2, quemador(.8), .08, .3, .3)
    hablan(a, "ciudad")
    return p


def historia_nubes():
    """8 compases, 20 s: sobre las nubes (0), la tormenta (5; rayo en 6,25), se le cae la etiqueta (8,125), la salvan (11,25) y la nieve (13,75)."""
    p = _pieza("historia-nubes", 8, 0.75)
    p.toca(73, 104, 56, 75, melodia("C5:1 E5:1 G5:1 A5:1  C6:2 G5:2", 80, largo=8))
    p.toca(46, 100, 44, 70, [(c * 4 + g * .5, 2, m, 64) for c, x in enumerate(("C7+", "F")) for g, m in enumerate(sorted(cerca(k, z) for z in (50, 62, 74) for k in ACORDES[x])[:8])])
    _gaviota(p, 3.5, 26.5, v=74)
    # La tormenta: trémolo, timbal y escalas que suben hasta que la cogen.
    p.toca(44, 104, 64, 60, [(8 + c * 4, 4, m, 70 + 6 * c) for c, x in enumerate(("Am", "Dm")) for m in sorted(cerca(k, 60) for k in ACORDES[x])] + [(16, 2, m, 86) for m in (60, 63, 66, 69)])
    p.toca(47, 112, 64, 60, [(10, 2, 33, 104)] + [(12 + g * .5, .4, 38, 60 + 5 * g) for g in range(11)])
    p.toca(45, 104, 56, 45, [(12 + g * .25, .22, m, 70 + g) for g, m in enumerate((57, 60, 64, 60, 57, 60, 65, 60, 59, 62, 65, 62, 59, 62, 67, 62, 60, 63, 66, 69, 72, 75))])
    p.toca(14, 90, 70, 80, [(18, 3, 79, 86), (18, 3, 72, 76)])
    _colchon(p, [("C7+", -6), ("F", -4), (None, 0), (None, 0), (None, 0), ("F", 2), ("Am", -4), ("F", 6)])
    p.toca(60, 100, 72, 85, melodia("C4:1 F4:1 A4:2  G4:1 E4:1 C5:2  A4:1 C5:1 D5:2", 80, 20, largo=12))
    p.toca(8, 92, 82, 85, [(24 + i * .5, .9, m, 54) for i, m in enumerate((88, 84, 81, 84, 86, 81, 77, 81, 89, 84, 81, 84, 86, 88, 91, 93))])
    a = p.ambiente
    a.ruido(250, 1100, lambda t: 0.25 + 0.75 * np.exp(-((t - .4) / .14) ** 2), 0.035)
    a.pon(0.2, quemador(1.2), .1, 0, .3)
    a.pon(1.0, pajaro(2), .05, .6, .8)
    a.pon(2.6, gaviota(1.0, 2), .08, .6, 1.0)
    for i, t in enumerate((5.0, 6.8, 8.4, 9.9)):
        a.cruza(t, rafaga(2.2, i, 260, 1800), .16, .9, -.9)
        a.pon(t, silbido(2.4, 420, 900, i), .05, .3, .8)
    a.pon(6.3, trueno(), .26, .3, .5)
    a.pon(9.0, trueno(2.6, 6), .13, -.6, .8)
    a.pon(7.4, llamada(1.2, 5), .11, .5, .6)
    a.pon(8.125, papel(.7, 4), .14, .3)
    a.cruza(8.4, papel(2.2, 5), .06, .2, -.9)
    a.pon(9.375, gaviota(1.35, 2), .13, .6, .5)
    a.pon(10.9, salto(1.1), .07, .3)
    a.pon(11.25, golpe(1.2, 2), .22, .3, .2)
    a.pon(11.5, gaviota(1.2, 1), .07, .2, .4)
    a.pon(15.0, papel(.25, 8), .05, .2)
    a.pon(16.0, gaviota(1.0, 2), .10, .2, .5)
    a.pon(17.6, silbido(2.4, 380, 640, 21), .04, .5, 1.6)
    hablan(a, "nubes")
    return p


def historia_glaciar():
    """8 compases, 20 s: aterrizan (0,6), siguen a la gaviota, el nido (5), el refugio (10 a 11,875) y le devuelve la etiqueta (15,625)."""
    p = _pieza("historia-glaciar", 8, 0.8)
    p.toca(47, 100, 64, 60, [(1, 1.5, 41, 96)])
    p.toca(8, 100, 80, 75, [(1 + i * .25, .3, m, 70) for i, m in enumerate((96, 93, 91, 88, 86, 84))])
    _gaviota(p, 3.5, 22.4, 28.6, v=70)
    p.toca(45, 104, 60, 45, [(4 + g * .5, .4, cerca(ACORDES["Am"][(0, 2, 1, 2)[g % 4]], 57), 74) for g in range(8)])
    p.toca(68, 92, 58, 85, melodia("A4:1 C5:1 E5:2  D5:1 C5:1 A4:2", 68, 8, largo=8))
    p.toca(14, 70, 84, 90, [(8, 3, 76, 50), (11, 1, 81, 44), (12, 3, 77, 50), (14, 2, 72, 44)])
    _colchon(p, [(None, 0), ("Am", -8), ("Am", -8), ("F", -8), ("F", 2), ("C", 10), ("F", 8), ("C", 12)], 49)
    p.toca(52, 84, 64, 100, [(c * 4, 4, m, v) for c, x, v in ((4, "F", 50), (5, "C", 66), (6, "F", 66), (7, "C", 74)) for m in sorted(cerca(k, 66) for k in ACORDES[x])])
    _apilar(p, 4, ("C5", "E5", "G5", "C6"))
    p.toca(60, 104, 70, 85, melodia("C4:.5 E4:.5 G4:.5 A4:2.5  C5:1 A4:1 G4:2  E4:1 G4:1 C5:2", 86, 20, largo=12))
    _final(p, 7)
    a = p.ambiente
    a.ruido(300, 1000, lambda t: np.where(t < .55, 0.7 + 0.3 * np.sin(2 * np.pi * t * 6), np.maximum(.12, 1 - (t - .5) * 9)), 0.03)
    a.pon(0.1, rafaga(.9, 3), .14, -.3)
    a.pon(0.625, golpe(.6), .28, 0, .5)
    a.pon(0.7, nieve_pisada(3, .2), .12, .1)
    a.pon(2.2, gaviota(1.0, 2), .11, .5, .8)
    a.cruza(2.9, nieve_pisada(7, .31), .12, -.3, .6)
    a.pon(3.6, silbido(4.0, 380, 700, 21), .07, -.4, 1.6)
    for i, t in enumerate((5.2, 7.2, 8.4)):
        a.pon(t, pio(3 + i % 2, .9 + .08 * i, i), .07, .2, .4)
    a.pon(7.6, rafaga(1.8, 8, 300, 1900), .13, -.4)
    _torre(a, 10, 10.625, 11.25, 11.875)
    a.pon(12.3, pio(5, 1.1, 7), .09, .1, .3)
    a.pon(13.0, pio(4, 1.2, 8), .06, .3, .3)
    a.pon(14.2, gaviota(.95, 2), .10, .3, .6)
    a.pon(14.9, papel(.3, 2), .10, .2)
    a.pon(15.625, papel(.25, 3), .13, 0)
    a.pon(17.6, pio(4, 1.15, 9), .06, .4, .3)
    a.pon(18.1, papel(.3, 6), .1, .3)
    for t, i in ((3.3, 1), (13.6, 4)):
        a.pon(t, hielo(i), .08, -.7, 1.8)
    hablan(a, "glaciar")
    return p


def historia_final():
    """9 compases, 22,5 s: las etiquetas de las demás (1,25 a 3,125), el mapa que se junta (7,5) con su camino (10 a 13,1) y en marcha (15). No cierra: continuará."""
    p = _pieza("historia-final", 9, 0.8)
    _colchon(p, [("Am", -8), ("F", -6), ("C", -4), ("F", 0), ("G", 4), ("C", 12), ("F", 10), ("G", 14), ("Gs", 8)], 49, 82)
    p.toca(40, 92, 50, 85, melodia("A4:1 C5:1 E5:2  F5:1 E5:1 C5:2  G4:1 C5:1 E5:2", 70, largo=12))
    p.toca(9, 90, 80, 75, [(2 + i, 1.4, nota(n), 76) for i, n in enumerate(("E5", "G5", "A5", "C6"))])
    # Los papeles que se dan la vuelta y el camino que se dibuja nota a nota.
    p.toca(12, 100, 60, 50, [(12 + i * .75, .4, m, 82) for i, m in enumerate((60, 64, 67, 69))])
    p.toca(8, 100, 82, 75, [(16 + i * .5, .8, m, 70 + 2 * i) for i, m in enumerate((72, 74, 76, 79, 81, 84, 86, 88, 91, 93))])
    p.toca(14, 100, 70, 85, [(21, 4, 84, 90), (21, 4, 76, 74)])
    p.toca(60, 108, 74, 85, melodia("C4:.5 E4:.5 G4:.5 A4:2.5  B4:1 A4:1 G4:1 D5:1  C5:3 -:1", 90, 24, largo=12))
    p.toca(0, 90, 64, 40, [(24 + g * .5, .2, 38 if g % 2 == 0 else 70, 40 + 2 * g) for g in range(20)] + [(24, 2, 49, 60)], tambor=True)
    p.toca(47, 104, 64, 70, [(24 + g, .8, 41 if g < 4 else 43, 66) for g in range(8)])
    _gaviota(p, 26.5, 32.5, v=72)
    a = p.ambiente
    a.ruido(300, 900, lambda t: 0.5 + 0.5 * np.sin(np.pi * t) ** 2, 0.012)
    a.pon(0.5, silbido(4.5, 420, 700, 9), .04, -.5, 1.6)
    for i, t in enumerate((1.25, 1.875, 2.5, 3.125)):
        a.pon(t, papel(.25, i), .13, -.6 + .4 * i)
    a.pon(4.4, gaviota(.95, 2), .08, .7, .8)
    for i, t in enumerate((7.5, 7.97, 8.44, 8.91)):
        a.pon(t, papel(.35, i + 9), .14, -.5 + .33 * i)
    a.pon(9.5, golpe(1.4, 3), .1, 0)
    a.pon(13.1, campana(84, 2.4), .08, .5, 1.2)
    a.cruza(15.2, nieve_pisada(20, .3125), .10, -.4, .5)
    a.pon(16.2, gaviota(1.0, 2), .10, .6, .8)
    a.cruza(16.4, aleteo(10, .16), .06, .3, .8)
    a.pon(20.4, llamada(1.0, 5), .08, .7, 1.8)
    a.pon(18.6, pio(4, 1.1, 5), .04, -.8, .8)
    hablan(a, "final")
    return p


ESCENAS = {f.__name__.replace("_", "-"): f for f in (historia_puerto, historia_ciudad, historia_nubes, historia_glaciar, historia_final)}
