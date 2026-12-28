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


def _persigue(p, desde, compases, acordes, v=84, expresion=()):
    """La persecución: contrabajo que anda y escobillas. Suena siempre que van detrás de la gaviota."""
    bajo = []
    for i in range(compases):
        x = ACORDES[acordes[i % len(acordes)]]
        r = cerca(x[0], 40)
        bajo += [((desde + i) * 4 + g, .9, m, v) for g, m in enumerate((r, cerca(x[1], r + 4), cerca(x[2], r + 6), cerca(x[1], r + 4)))]
    p.toca(32, 110, 62, 20, bajo, expresion=expresion)
    p.toca(40, 100, 64, 25, [((desde + c) * 4 + g, .2, k, w) for c in range(compases) for g, k, w in ((0, 51, 58), (1, 51, 66), (1.66, 51, 42), (2, 51, 58), (3, 51, 66), (3.66, 51, 42), (1, 38, 46), (3, 38, 46))], tambor=True)


GAVIOTA = "G5:.34 E6:.66 D6:.5 B5:.5"  # Su motivo, en flautín: se oye cada vez que manda ella.


def _gaviota(p, *pulsos, v=80, octava=0):
    p.toca(72, 92, 80, 55, [n for t in pulsos for n in melodia(GAVIOTA, v, t, octava)])


CASA = "C4:.5 E4:.5 G4:.5 A4:2 G4:.5"  # El motivo de la casa: el de la etiqueta. Entero, roto o a pleno pulmón, sale en todas.


def _acordes(p, trozos, programa=48, volumen=84, centro=60, eco=80, expresion=(), bajo=True):
    """Acordes tenidos: `(pulso, dura, acorde, fuerza)`."""
    p.toca(programa, volumen, 64, eco, [(t, d, m, v) for t, d, x, v in trozos for m in sorted(cerca(k, centro) for k in ACORDES[x])], expresion=expresion)
    if bajo:
        p.toca(43, volumen, 64, 45, [(t, d, cerca(ACORDES[x][0], 38), v + 6) for t, d, x, v in trozos], expresion=expresion)


def _tiembla(p, desde, hasta, notas, v=86, crece=(30, 120)):
    """Trémolo de cuerdas que crece hasta el golpe."""
    p.toca(44, 112, 64, 55, [(desde, hasta - desde, m, v) for m in notas], expresion=((desde, crece[0]), (hasta, crece[1])))


def _golpazo(p, t, notas=(38, 45, 50), v=108):
    """El golpe: timbal, metales cortos y plato."""
    p.toca(47, 116, 64, 60, [(t, 1.2, notas[0], v)])
    p.toca(61, 96, 64, 55, [(t, .3, m + 12, v - 14) for m in notas])
    p.toca(0, 86, 64, 55, [(t, 1, 49, 74), (t, .2, 36, 96)], tambor=True)


def _rasga(p, desde, notas, cada=.125, programa=46, v=74, sube=0):
    """Arpa o carillón, nota tras nota."""
    p.toca(programa, 100, 56, 75, [(desde + i * cada, 1.5 if programa == 46 else .3, m, min(120, v + sube * i)) for i, m in enumerate(notas)])


def _iris(p, dura):
    p.ambiente.pon(.02, iris(1.4), .05, 0, .5)
    p.ambiente.pon(dura - 1.5, iris(1.4, False), .05, 0, .5)


def _torre(a, *segundos):
    """Cajas que se apilan: salto, golpe y cada una un poco más aguda."""
    for i, t in enumerate(segundos):
        a.pon(t - .32, salto(0.8 + .14 * i), .05, -.2 + .1 * i)
        a.pon(t, golpe(0.85 + .16 * i, i), .24, -.1 + .1 * i, .15)


def historia_puerto():
    """12 compases, 30 s: la etiqueta (0), la gaviota (4,4) se la quita (6,25), al agua (9,375), la torre (12,5 a 13,75), el lazo (15), arriba (16,25) y el tranvía (24,4; sale en 26,25)."""
    p = _pieza("historia-puerto", 12, 0.45)
    p.fuerza = [(0, .9), (4.9, .9), (6.1, 1.15), (6.18, 0), (6.24, 0), (6.25, 1.2), (9.2, 1), (9.36, 0), (9.6, 0), (10.2, .5), (11.6, .6), (12.4, .9), (15.5, 1.1), (15.62, .4), (16.2, 1.25), (18, 1), (18.4, .6), (19.4, .6), (21.5, .95), (30, 1)]
    # La casa: caja de música, clarinete y acordeón, como un recuerdo.
    p.toca(10, 104, 74, 70, melodia(CASA, 78, 0, 1))
    p.toca(71, 104, 54, 50, melodia(CASA + "  A4:.5 C5:.5 B4:.5 G4:1", 80, 4))
    p.toca(21, 80, 78, 45, melodia("E4:1 G4:1 C5:2  F4:1 A4:1 G4:1", 66), expresion=((0, 60), (4, 100), (7, 110)))
    _guitarra(p, ("C", "F"), 76, 54)
    _gaviota(p, 7, 16.8, 32.6, 45)
    _tiembla(p, 8, 10, (57, 62, 65, 68))
    p.toca(73, 100, 70, 45, [(8.6 + i * .125, .12, m, 78 + i) for i, m in enumerate(range(96, 85, -1))])
    _golpazo(p, 10)
    # Tira que tira, y se tambalea en el borde.
    p.toca(45, 110, 64, 35, [(10.5 + g * .25, .2, m, 88) for g, m in enumerate((57, 58, 57, 58, 60, 61, 60))])
    p.toca(70, 108, 58, 40, melodia("E3:.5 F3:.5 E3:.5 F3:.5", 88, 12))
    p.toca(13, 104, 70, 40, [(14 + i * .11, .12, m, 94) for i, m in enumerate((88, 84, 81, 79, 76, 72, 69, 67, 64))])
    # En el agua: sola y sin su etiqueta.
    p.toca(68, 100, 58, 85, melodia("E4:.75 D4:.25 C4:.5 A3:1", 74, 16.5))
    _acordes(p, [(15.5, 4, "Am", 52)], expresion=((15.5, 40), (19, 90)))
    # La torre y el lazo.
    _apilar(p, 5, ("C5", "E5", "G5"))
    p.toca(45, 104, 60, 40, [(19 + g * .5, .3, m, 70 + 3 * g) for g, m in enumerate((48, 55, 50, 57, 52, 59, 53, 60))])
    _rasga(p, 22.5, (60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86), sube=2)
    _tiembla(p, 24, 25, (59, 62, 67, 71), 92)
    _rasga(p, 25, (67, 71, 74, 79, 83, 86, 91), .14, 11, 84, 3)
    _golpazo(p, 26, (36, 43, 48), 104)
    _final(p, 6.5, "C")
    # ¡Arriba! La casa, a pleno pulmón… y se acuerda de que no la tiene.
    p.toca(56, 88, 50, 55, melodia("C4:.34 E4:.33 G4:.33 C5:1.5", 88, 26))
    p.toca(48, 100, 70, 60, melodia("E5:1 G5:1.5", 80, 26))
    p.toca(71, 104, 54, 70, melodia("C4:.5 E4:.5 G4:1", 66, 29))
    _acordes(p, [(26, 2.5, "C", 78), (28.75, 2.5, "Am", 48), (31.25, 1.75, "F", 58), (33, 1, "G", 68)])
    p.toca(60, 100, 72, 75, melodia("A3:.5 C4:.5 F4:1 G4:1", 74, 31, largo=3), expresion=((31, 70), (34, 120)))
    # Al tranvía.
    _persigue(p, 8.5, 3, ("F", "G", "C"))
    p.toca(71, 106, 54, 45, melodia("A4:.5 C5:.5 E5:1 D5:.5 C5:.5 A4:1  B4:.5 D5:.5 G5:1 -:.5 E5:.5 D5:.5 G4:.5", 86, 34, largo=8))
    p.toca(25, 90, 44, 35, [(34 + c * 4 + g, .4, m, 62) for c, x in enumerate(("F", "G", "C")) for g in (.5, 1.5, 2.5, 3.5) for m in sorted(cerca(k, 60) for k in ACORDES[x])])
    p.toca(45, 104, 80, 40, [(t / PULSO_S, .3, m, 86) for t, m in zip((22.675, 22.9875, 23.3, 23.6125), (65, 69, 72, 77))])
    p.toca(56, 86, 50, 50, melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:.5 C5:2", 84, 42))
    _acordes(p, [(42, 3, "C", 70), (45, 3, "F", 66)], expresion=((42, 110), (45.5, 110), (48, 40)))
    a = p.ambiente
    _iris(p, 30)
    a.sigue(140, 1200, [(0, .5), (8.8, .7), (9.6, 1.3), (12, .9), (18, .5), (21, .8), (30, .4)], .013)
    for t in (0, 7, 14, 21):
        a.cruza(t, grabado(122, 60, 6), .07, -.5, .4)
    a.pon(1.1, campana(nota("G5")), .02, .5, 1.2)
    a.pon(3.3, sirena((41, 48), 1.6), .035, -.7, 1.5)
    a.pon(4.0, gaviota(1.0, 2), .13, .8, .8)
    a.cruza(5.2, aleteo(8, .12), .12, .9, .1)
    a.cruza(5.5, silbido(.75, 1500, 500, 4), .06, .8, .1)
    a.pon(6.25, papel(.4), .2, .1)
    for i, t in enumerate((6.5, 6.75, 7.0, 7.2)):
        a.pon(t, cuerda(.22, i), .07, .1)
    a.pon(7.38, papel(.2, 3), .18, .2)
    a.cruza(7.45, aleteo(9), .11, .2, .8)
    a.pon(7.9, cuerda(.7, 9), .05, .1)
    a.pon(8.72, salto(1.1), .06, .2)
    a.pon(9.375, chapuzon(), .17, .3, .5)
    a.pon(10.2, golpe(1.6, 4), .05, .7)
    a.pon(10.45, llamada(1.05, 6), .13, .6, .7)
    a.cruza(13.0, aleteo(8), .08, .6, 1)
    _torre(a, 12.5, 13.125, 13.75)
    a.pon(14.1, papel(.45, 12), .06, -.1)
    a.pon(14.65, rafaga(.35, 3, 500, 3000), .1, .1)
    a.pon(14.98, gota(76), .07, .4, .3)
    a.pon(15.05, cuerda(.5), .08, .2)
    a.pon(15.625, chapuzon(), .1, .3, .4)
    a.pon(15.75, salto(1.4, .4), .05, .1)
    a.pon(16.25, golpe(1.3, 3), .22, 0, .15)
    a.pon(17.0, nieve_pisada(3, .16), .04, 0)
    a.pon(20.2, gaviota(1.0, 2), .06, .8, 1.6)
    a.pon(20.9, tranvia(), .1, .8, .6)
    a.cruza(21.0, tren(3.1, PULSO_S / 2), .1, .9, .2)
    a.pon(23.3, frenazo(.4), .02, .3)
    for i in range(4):
        a.pon(22.675 + i * .3125, golpe(.7 + .08 * i, i + 20), .13, -.2)
        a.pon(22.7 + i * .3125, gota(66 + 3 * i), .05, -.2, .3)
        a.pon(24.375 + i * .3125, golpe(1.1 + .1 * i, i + 5), .12, -.2 + .1 * i)
    a.pon(25.9, tranvia(3), .12, .1, .4)
    a.cruza(26.25, tren(4.6, PULSO_S / 2), .1, 0, -.4)
    a.pon(28.1, gaviota(1.05, 2), .11, .3, .9)
    hablan(a, "puerto")
    return p


def historia_ciudad():
    """12 compases, 30 s: en tranvía (0; para en 5,6), la escalera (7,35 a 11,25), la torre (12,5 a 14,375), se caen (17,5), el nudo (22,5, 23,1 y 23,75) y arriba (24,4)."""
    p = _pieza("historia-ciudad", 12, 0.4)
    p.fuerza = [(0, .9), (4.4, .95), (5.6, .5), (6.1, .5), (7.3, .7), (11.2, 1.15), (11.25, 1.2), (12.3, .8), (14.7, .7), (16.1, 1.1), (16.2, 0), (16.3, 1), (17.45, 1), (17.52, .2), (18.2, .5), (20, .9), (22.2, .5), (23.9, .8), (24, 0), (24.35, 0), (24.6, 1), (25.6, 1.25), (30, 1.1)]
    _persigue(p, 0, 2, ("C6", "Am7"), 88)
    p.toca(0, 86, 42, 35, [(c * 4 + g, .4, m, 60) for c, x in enumerate(("C6", "Am7")) for g in (.66, 2, 3.66) for m in sorted(cerca(k, 62) for k in ACORDES[x])])
    p.toca(59, 104, 56, 45, melodia("-:1 C4:.33 E4:.33 G4:.34 A4:1.5 G4:.5  E4:.5 G4:.5 C5:1", 84, largo=6))
    p.toca(57, 100, 60, 40, melodia("A4:.5 G4:.5 E4:.5 D4:.5 C4:.5", 82, 7))
    _gaviota(p, 5.1, 15.2, 26, v=78)
    # La escalera: cada tramo, un peldaño más arriba y más fuerte.
    escala = (48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74)
    p.toca(45, 112, 60, 40, [(11.75 + i * .39 + j * .0975, .1, escala[i] + (0, 4, 7, 4)[j] + (12 if i > 7 else 0), 72 + 2 * i) for i in range(16) for j in (0, 2)], expresion=((11.75, 60), (18, 125)))
    p.toca(45, 104, 80, 40, [(11.75 + g * .5, .3, m, 78) for g, m in enumerate((36, 43) * 6)], expresion=((11.75, 60), (18, 120)))
    p.toca(0, 96, 64, 25, [(11.75 + g * .25, .1, 51 if g % 2 else 42, 44 + 1.5 * g) for g in range(25)], tambor=True)
    # La puerta se abre y ahí está toda la ciudad.
    _golpazo(p, 18, (41, 48, 53), 92)
    _acordes(p, [(18, 2, "F", 76), (20, 4, "Am", 50)], expresion=((18, 115), (20, 70), (24, 60)))
    p.toca(60, 100, 70, 85, melodia("C4:.5 F4:.5 A4:1", 86, 18))
    _apilar(p, 5, ("C5", "D5", "E5", "G5"))
    # Casi… casi…
    _tiembla(p, 24, 25.8, (64, 67, 71, 74), 84, (25, 120))
    p.toca(11, 96, 60, 60, melodia("E5:.5 F5:.5 G5:.5 A5:.3", 76, 24))
    p.toca(13, 104, 70, 40, [(26.3 + i * .15, .15, m, 90) for i, m in enumerate((88, 86, 83, 81, 79, 76, 74, 72, 69, 65, 62))])
    _golpazo(p, 28, (36, 43, 47), 96)
    p.toca(66, 96, 60, 65, melodia("E4:.75 D4:.25 C4:.75", 70, 28.4))
    _rasga(p, 29.6, (84, 88, 91, 95), .15, 8, 72, 4)
    p.toca(71, 100, 54, 55, melodia("C5:.5 E5:.5 G5:.5 -:.5  C5:.33 D5:.33 E5:.34 G5:1", 80, 30.5))
    _acordes(p, [(30.5, 1.5, "F", 54), (32, 2, "G", 64), (34, 2, "C", 72)], expresion=((30.5, 60), (36, 115)))
    p.toca(45, 104, 60, 40, [(34 + g * .5, .3, m, 84) for g, m in enumerate((64, 67, 72, 76))])
    # El nudo: contrabajo, y cada vuelta que se suelta sube.
    for i, x in enumerate((36, 37, 38)):
        p.toca(43, 116, 60, 40, [(x, .35, 40 + i, 100), (x + .5, .3, 47 + i, 84)])
        p.toca(45, 108, 72, 45, [(x + .12 * j, .1, 64 + i * 2 + j * 4, 86) for j in range(3)])
    _tiembla(p, 37.5, 38.5, (62, 65, 68, 71), 88, (30, 120))
    # Vuelan.
    _rasga(p, 39.2, (48, 55, 60, 64, 67, 72, 76, 79, 84, 88, 91, 96), .12, sube=2)
    _golpazo(p, 41, (36, 43, 48), 94)
    p.toca(60, 112, 72, 80, melodia("C4:.5 E4:.5 G4:.5 A4:1.5 G4:1  C5:1 B4:.5 G4:1.5", 92, 41))
    p.toca(48, 112, 56, 80, melodia("E5:1 G5:1 C6:2  A5:1 G5:2", 84, 41), expresion=((41, 110), (45, 120), (48, 60)))
    _acordes(p, [(41, 4, "C", 78), (45, 3, "F", 72)], expresion=((41, 115), (45.5, 115), (48, 50)))
    _rasga(p, 45, (65, 69, 72, 77, 81, 84, 89, 93), .25)
    a = p.ambiente
    _iris(p, 30)
    a.sigue(70, 420, [(0, 1), (7, 1), (10, .5), (11.3, .35), (24, .3), (28, .1), (30, 0)], .016)
    a.sigue(300, 1100, [(0, 0), (11.1, 0), (11.4, 1), (17, .8), (19, 1.2), (25, 1), (28, 1.8), (30, 1.4)], .01)
    a.pon(0.35, gaviota(1.05, 1), .08, .1, .6)
    a.cruza(0, tren(4.6, PULSO_S / 2), .13, -.2, .2)
    a.pon(1.5, tranvia(3), .11, -.2, .4)
    a.cruza(2.4, coche(2.4), .13, .9, -.9)
    a.pon(2.9, claxon((60, 64)), .06, .7, .5)
    a.pon(3.3, gaviota(1.0, 2), .09, .8, .7)
    a.pon(4.45, frenazo(1.1), .045, 0)
    a.pon(5.6, golpe(.6, 3), .1, 0)
    a.pon(5.7, tranvia(1), .06, 0, .3)
    for i in range(4):
        a.pon(6.5 + i * .14, golpe(1 + .1 * i, i + 30), .14, -.1)
    a.cruza(6.7, pasos(7, .1), .1, -.3, .1)
    a.cruza(7.5, pasos(34, .108, 1.2), .12, -.2, .2)
    a.pon(11.22, golpe(.7, 8), .24, -.2, .5)
    a.cruza(11.4, pasos(6, .1), .1, -.3, .1)
    a.pon(9.7, gaviota(1.0, 2), .04, .4, 1.6)
    _torre(a, 12.5, 13.125, 13.75, 14.375)
    for t in (14.85, 15.4, 15.8):
        a.pon(t, cuerda(.45, int(t * 10)), .07, 0)
    a.pon(15.95, papel(.15, 3), .08, .1)
    a.pon(16.28, llamada(1.1, 6), .14, .3, .8)
    a.cruza(16.3, aleteo(12), .12, .1, .8)
    a.cruza(16.5, silbido(1.0, 1300, 380, 6), .05, -.2, .1)
    for i, t in enumerate((17.3, 17.4, 17.5, 17.58)):
        a.pon(t, golpe(.75 + .12 * i, i + 3), .2, -.4 + .2 * i, .2)
    a.pon(17.52, cuerda(.6, 14), .08, .5)
    a.pon(18.1, salto(1.5, .16), .06, .5)
    a.pon(20.7, salto(1.0), .05, .4)
    a.pon(21.15, golpe(1.2, 7), .11, .3)
    for i, t in enumerate((21.25, 21.5625, 21.875)):
        a.pon(t, golpe(.8 + .15 * i, i + 9), .13, .4)
        a.pon(t + .05, cuerda(.3, i + 40), .05, .4)
    for i, t in enumerate((22.5, 23.125, 23.75)):
        a.pon(t, cuerda(.42, i + 7), .15 + .02 * i, 0)
        a.pon(t + .12, rafaga(.3, i + 60, 500, 2600), .1, .1)
        a.pon(t + .36, golpe(1.7 + .2 * i, i + 44), .06, .1)
    a.pon(24.0, latigo(), .24, .1, .5)
    a.pon(24.4, quemador(1.3), .17, .2, .3)
    a.pon(25.15, salto(1.2, .35), .07, .1)
    a.pon(25.625, golpe(1.1, 21), .2, .2, .2)
    a.pon(25.7, cuerda(.5, 8), .06, .2)
    a.pon(26.3, quemador(1.2), .1, .1, .5)
    a.cruza(27.4, rafaga(2.4, 12, 300, 1600), .06, -.6, .6)
    hablan(a, "ciudad")
    return p


def historia_nubes():
    """11 compases, 27,5 s: salen de las nubes (1,5), rayos (7,5 y 10), se le cae la etiqueta (10,6), la duda (12,5), la cogen (14,4), la cura (17), las montañas (20) y se rasga la tela (23,1)."""
    p = _pieza("historia-nubes", 11, 0.8)
    p.fuerza = [(0, .9), (5.6, .9), (7.4, 1), (7.45, .1), (7.9, .7), (9.9, 1.1), (9.95, .1), (10.4, .8), (12.3, .9), (12.45, .35), (13.6, .35), (13.75, 1), (14.4, 1.25), (15.7, .9), (19, .8), (22, 1.15), (23, .9), (23.1, 0), (23.3, .9), (27.5, 1)]
    _rasga(p, 1, (60, 64, 67, 71, 72, 76, 79, 83, 84, 88), .14, sube=2)
    p.toca(73, 106, 56, 75, melodia("C5:.5 E5:.5 G5:.5 A5:1.5 G5:1  C6:1.5 B5:.5 G5:1", 80, 2.4))
    p.toca(46, 100, 44, 70, [(2 + c * 4 + g * .5, 2, m, 62) for c, x in enumerate(("C7+", "F")) for g, m in enumerate(sorted(cerca(k, z) for z in (50, 62, 74) for k in ACORDES[x])[:8 if c == 0 else 6])])
    _acordes(p, [(1.5, 4.5, "C7+", 62), (6, 3, "F", 58)], expresion=((1.5, 60), (3, 115), (7, 100), (9, 60)))
    _gaviota(p, 6.6, v=74)
    # La tormenta: cada rayo corta la música y vuelve más grave.
    _tiembla(p, 8.6, 12, (45, 52, 57, 60), 80, (20, 120))
    _golpazo(p, 12, (33, 45, 51), 112)
    p.toca(47, 112, 64, 60, [(12.75 + g * .5, .4, 38 if g % 4 else 33, 66 + 5 * g) for g in range(7)])
    p.toca(48, 108, 60, 55, [(12.6 + g * .25, .22, m, 78 + g) for g, m in enumerate((57, 60, 64, 60, 57, 60, 65, 60, 59, 62, 65, 68, 71))])
    _golpazo(p, 16, (32, 44, 50), 116)
    p.toca(44, 104, 64, 60, [(16.6, 3.2, m, 88) for m in (56, 59, 62, 65)], expresion=((16.6, 110), (18, 80), (19.8, 120)))
    p.toca(13, 92, 70, 60, [(17 + i * .28, .2, m, 80) for i, m in enumerate((91, 88, 90, 87, 85, 82, 80, 77, 74, 71))])
    # ¿Su etiqueta o la gaviota? El motivo de la casa, roto, y el corazón.
    p.toca(10, 104, 40, 80, melodia("C5:.4 E5:.4 G5:.6", 74, 20.1))
    p.toca(68, 92, 88, 80, melodia("A4:.4 C5:.4", 70, 21.3))
    p.toca(47, 104, 64, 40, [(20 + g, .3, 36, w) for g, w in ((0, 74), (.35, 58), (1, 80), (1.35, 62))])
    p.toca(48, 116, 60, 55, [(21.9 + i * .125, .13, m, 84 + 3 * i) for i, m in enumerate((60, 62, 64, 65, 67, 69, 71, 72, 74))])
    _golpazo(p, 23, (41, 48, 53), 106)
    p.toca(60, 112, 72, 80, melodia("F4:.5 A4:.5 C5:1", 96, 23))
    _acordes(p, [(23, 2, "F", 84), (25, 2, "C", 66), (27, 4, "F", 50), (31, 2, "Am", 52), (33, 4, "F", 66)], expresion=((23, 125), (26, 80), (31, 70), (36, 125), (37, 110)))
    # La venda: una nana, tres vueltas de carillón.
    p.toca(8, 100, 80, 85, melodia("A5:.5 C6:.5 F6:1  E6:.5 C6:.5 A5:1", 60, 27) + melodia("G5:.5 A5:.5 C6:1", 58, 31))
    p.toca(71, 100, 54, 75, melodia("C4:1 F4:1 A4:1.5 G4:.5", 72, 27))
    _gaviota(p, 31.2, v=76)
    p.toca(60, 108, 72, 85, melodia("C4:.5 E4:.5 A4:1 C5:1 D5:1", 84, 33), expresion=((33, 80), (36, 125)))
    # Y la tela se rasga.
    p.toca(57, 104, 56, 45, melodia("G4:.75 F4:.75 E4:.75 D4:.75", 90, 37.6))
    p.toca(58, 104, 72, 40, [(40.6, 3, 36, 88)], expresion=((40.6, 110), (43.6, 30)))
    p.toca(45, 104, 60, 45, [(37.5 + i * .5, .3, m, 86 - i) for i, m in enumerate((72, 71, 70, 69, 68, 67, 66, 65, 64, 63, 62, 61))])
    _tiembla(p, 40.5, 44, (53, 56, 59), 74, (40, 105))
    a = p.ambiente
    _iris(p, 27.5)
    a.sigue(250, 1100, [(0, .25), (5.4, .3), (7.3, 1), (14.5, 1.1), (16.5, .35), (22.8, .25), (23.3, .9), (27.5, 1.2)], .034)
    a.sigue(1600, 6000, [(0, 0), (5.9, 0), (7.4, 1), (14.8, 1), (16.6, 0), (30, 0)], .022)
    a.cruza(.4, rafaga(1.6, 40, 300, 2400), .1, -.4, .4)
    a.pon(1.7, quemador(1.2), .1, 0, .3)
    a.pon(3.0, pajaro(2), .04, .6, .8)
    a.pon(4.2, gaviota(1.0, 2), .1, .6, .9)
    for i, t in enumerate((6.2, 8.2, 10.4, 12.0, 13.9)):
        a.cruza(t, rafaga(2.0, i, 260, 1800), .13, .9, -.9)
        a.pon(t, silbido(2.2, 420, 900, i), .045, .3, .8)
    a.pon(5.9, trueno(2.8, 11), .07, -.7, 1.4)
    a.pon(7.5, trueno(), .3, .3, .5)
    a.pon(8.8, trueno(2.6, 6), .1, .8, 1.2)
    a.pon(10.0, trueno(3.2, 9), .3, .4, .5)
    a.pon(10.1, llamada(1.35, 4), .13, .5, .5)
    a.pon(10.625, papel(.5, 4), .16, .4)
    a.cruza(11.0, papel(2.4, 5), .06, .3, -.9)
    a.cruza(11.6, silbido(2.4, 700, 1500, 14), .04, .6, .4)
    a.pon(12.9, gaviota(1.4, 2), .09, .7, .8)
    a.pon(13.8, salto(1.0, .4), .08, 0)
    a.cruza(13.85, rafaga(.5, 33, 500, 2600), .1, 0, .5)
    a.pon(14.375, golpe(1.2, 2), .24, .5, .2)
    a.pon(14.42, brillo(79), .04, .5, .8)
    a.pon(14.7, cuerda(.8, 4), .08, .2)
    a.pon(15.2, salto(1.1, .35), .05, .3)
    a.pon(15.625, golpe(.9, 6), .2, 0, .2)
    for i, t in enumerate((17.0, 17.5, 18.0)):
        a.pon(t, papel(.35, i + 50), .06, .2)
    a.pon(18.45, brillo(84), .03, .3, .8)
    a.pon(19.5, gaviota(1.0, 2), .1, .3, .7)
    a.pon(20.6, silbido(2.4, 380, 640, 21), .035, .5, 1.6)
    a.pon(23.05, papel(.5, 77), .26, -.2, .2)
    a.pon(23.2, escape(3.4), .13, -.3, .2)
    a.pon(23.4, llamada(1.2, 3), .08, .3, .5)
    a.cruza(24.6, silbido(2.9, 1100, 330, 8), .05, -.3, .5)
    a.pon(24.0, cuerda(1.2, 16), .06, .1)
    hablan(a, "nubes")
    return p


def historia_glaciar():
    """11 compases, 27,5 s: aterrizan (1,25), salen de la tela (3,75 a 4,7), el nido (8,75), la duda (11), el muro (13,75 a 15,6), el sol (16), su etiqueta (21,25) y la del árbol (24)."""
    p = _pieza("historia-glaciar", 11, 0.85)
    p.fuerza = [(0, 1), (1.18, 1), (1.24, 0), (1.25, 1.1), (3, .5), (4.9, .8), (8.2, .8), (9, .6), (11, .7), (12.9, .6), (15.6, 1), (15.75, .15), (16.3, .4), (17.5, 1), (20.5, .7), (21.2, .4), (21.3, 1.1), (23, .8), (27.5, .8)]
    p.toca(44, 110, 64, 55, [(0, 1.9, m, 88) for m in (56, 59, 62, 65)], expresion=((0, 70), (1.9, 120)))
    p.toca(48, 108, 60, 50, [(i * .19, .2, m, 86) for i, m in enumerate((84, 81, 79, 76, 72, 69, 67, 64, 60, 57))])
    _golpazo(p, 2, (33, 45, 52), 112)
    # Debajo de la tela, y ¡plop!, una a una.
    p.toca(70, 104, 60, 50, melodia("A2:.5 C3:.5 B2:.5 C3:.5", 78, 4))
    p.toca(45, 112, 64, 45, [(6 + i * .5, .3, m, 92) for i, m in enumerate((72, 69, 65, 60))])
    # Contra el viento.
    p.toca(45, 108, 60, 45, [(8 + g * .5, .4, cerca(ACORDES["Am"][(0, 2, 1, 2)[g % 4]], 50), 80) for g in range(11)])
    p.toca(68, 96, 58, 85, melodia("A4:1 C5:.5 E5:1.5  D5:.5 C5:.5 A4:1", 74, 8.5, largo=5))
    _acordes(p, [(8, 3, "Am", 50), (11, 3, "Dm", 46), (14, 2, "F", 42), (16, 1.6, "C", 48), (17.6, 2.4, "Am", 48), (20, 2, "F", 52)], expresion=((8, 100), (11, 110), (14, 60), (17, 90), (22, 100)))
    _gaviota(p, 6.9, 12.6, 30, v=70)
    # El nido: una nana. Ve la casa… y ve quién duerme debajo.
    p.toca(8, 102, 80, 85, melodia("E6:.5 C6:.5 G5:1", 62, 14) + melodia("C5:.4 E5:.4 G5:.7", 74, 16))
    p.toca(42, 100, 56, 80, melodia("A3:.7 G3:.5 E3:.7", 74, 17.6))
    p.toca(71, 98, 54, 80, melodia("C4:.7 F4:.6 A4:.7", 72, 20))
    _apilar(p, 5.5, ("C5", "E5", "G5", "C6"))
    _tiembla(p, 22, 25, (57, 60, 64), 74, (40, 115))
    # Cesa el viento y sale el sol.
    p.toca(52, 92, 64, 100, [(t, d, m, v) for t, d, x, v in ((26, 3, "C", 62), (29, 3, "F", 70), (34, 3, "C", 76)) for m in sorted(cerca(k, 66) for k in ACORDES[x])], expresion=((26, 30), (28, 120), (32, 80), (34, 120), (37, 60)))
    _acordes(p, [(26, 3, "C", 62), (29, 3, "F", 64), (32, 2, "G", 54), (34, 2, "C", 76), (36, 2, "F", 66), (38, 2, "Am", 50), (40, 4, "F", 48)], 49, expresion=((26, 40), (28, 115), (32, 90), (34, 118), (38, 80), (44, 50)))
    p.toca(60, 106, 70, 85, melodia("C4:.5 E4:.5 G4:.5 A4:1.5  C5:1 A4:1 G4:1.5", 84, 26.5))
    _rasga(p, 26, (60, 64, 67, 72, 76, 79, 84, 88), .2)
    # Su etiqueta: el motivo, entero por fin.
    p.toca(10, 108, 74, 80, melodia(CASA, 86, 34, 1))
    p.toca(48, 108, 60, 80, melodia("E5:.5 G5:.5 C6:2 B5:.5 A5:1", 78, 34))
    p.toca(71, 104, 54, 70, melodia(CASA, 80, 34))
    # ¿Y ese árbol? Una pregunta que se queda en el aire.
    p.toca(8, 100, 82, 95, melodia("A5:.5 E6:.5 B5:1  A5:.5 C6:.5 F6:1", 66, 38.4))
    p.toca(89, 74, 64, 90, [(38, 6, m, 60) for m in (57, 64, 71)], expresion=((38, 20), (41, 100), (44, 50)))
    a = p.ambiente
    _iris(p, 27.5)
    a.sigue(300, 1000, [(0, .8), (1.3, .9), (3.5, .7), (5.5, 1.3), (8, 1.2), (8.8, .8), (10, 1.1), (11.5, .75), (13.2, 1.2), (15.5, 1.3), (15.9, .15), (17, .08), (27.5, .15)], .034)
    a.cruza(0, silbido(1.2, 1300, 380, 3), .1, -.7, 0)
    a.pon(1.25, golpe(.55), .3, -.1, .5)
    a.cruza(1.3, derrape(1.35), .17, -.2, .4)
    a.pon(2.3, rafaga(.7, 5, 200, 1500), .1, .2)
    a.pon(2.5, nieve_pisada(2, .2), .1, .3)
    for i in range(4):
        a.pon(3.45 + i * .3125, papel(.25, i + 30), .05, .2)
        a.pon(3.75 + i * .3125, salto(1.4 - .15 * i, .16), .08, .3)
        a.pon(4.15 + i * .3125, nieve_pisada(1, .2), .1, .3)
    a.pon(4.3, gaviota(1.0, 2), .11, .6, .8)
    a.cruza(4.95, nieve_pisada(11, .31), .13, -.3, .4)
    for i, t in enumerate((5.0, 6.6, 9.4, 12.8, 14.3)):
        a.cruza(t, rafaga(2.0, i + 8, 280, 1700), .11, -.9, .9)
        a.pon(t + .3, silbido(2.2, 380, 760, i + 20), .045, -.4, 1.2)
    a.pon(8.1, gaviota(.95, 1), .08, .6, .6)
    for i, t in enumerate((8.95, 9.5, 10.5, 11.0)):
        a.pon(t, pio(3 + i % 2, .9 + .06 * i, i), .07, .2, .4)
    a.pon(9.75, nieve_pisada(2, .25), .08, -.2)
    a.pon(10.3, brillo(84, (0, 7, 12)), .035, .1, .8)
    a.pon(12.25, papel(.4, 14), .08, .1)
    a.pon(12.7, pio(2, .8, 30), .04, .2, .3)
    _torre(a, 13.75, 14.375, 15, 15.625)
    a.pon(16.0, brillo(72, (0, 7, 12, 16, 19, 24)), .035, .2, 1.8)
    a.pon(16.6, pio(5, 1.1, 7), .08, .2, .3)
    a.pon(17.8, pio(4, 1.2, 8), .05, .3, .3)
    a.pon(18.7, gaviota(.95, 2), .1, .4, .6)
    for i, t in enumerate((19.45, 19.65)):
        a.pon(t, nieve_pisada(1, .2), .1, -.2)
    a.pon(20.2, papel(.35, 2), .1, .2)
    a.pon(21.25, papel(.25, 3), .12, 0)
    a.pon(21.27, brillo(84), .06, 0, 1.2)
    a.pon(21.6, gaviota(1.0, 1), .06, .3, .6)
    a.pon(23.0, pio(3, 1.15, 9), .05, .4, .3)
    a.pon(23.7, papel(.35, 6), .1, .3)
    a.cruza(24.0, nieve_pisada(3, .25), .07, .3, 0)
    for t, i in ((7.4, 1), (19.9, 4), (25.6, 5)):
        a.pon(t, hielo(i), .06, -.7, 1.8)
    hablan(a, "glaciar")
    return p


def historia_final():
    """12 compases, 30 s: la noche y las etiquetas (2,5 a 4,4), las perdidas en el cielo (5,9), les dan la vuelta (10), el camino (12,5 a 18,1), amanece (21) y en marcha (22,5). No cierra: continuará."""
    p = _pieza("historia-final", 12, 0.85)
    p.fuerza = [(0, 1.35), (9, 1.3), (12, 1), (18, 1.3), (18.4, 1), (20.4, .9), (22.4, 1.15), (30, 1.1)]
    _acordes(p, [(0, 4, "Am", 46), (4, 4, "F", 46), (8.4, 3.6, "Am", 56), (12, 4, "Dm", 56), (16, 4, "F", 44), (20, 3, "C", 50), (23, 3, "F", 54), (26, 3, "G", 62), (29, 3.6, "C", 66), (32.6, 1.7, "F", 60), (34.3, 1.7, "G", 82), (36, 4, "C", 84), (40, 4, "F", 82), (44, 4, "Gs", 74)], 49,
             expresion=((0, 50), (4, 90), (8.4, 70), (12, 115), (16, 60), (20, 80), (29, 118), (32.5, 60), (36, 127), (45, 120), (48, 60)))
    p.toca(24, 88, 46, 70, [(g * .5, 1.4, m, 60) for g, m in enumerate((57, 64, 69, 72, 64, 69, 57, 64, 53, 60, 65, 69, 60, 65, 53, 60))])
    p.toca(9, 92, 80, 75, [(4 + i, 1.4, nota(n), 78) for i, n in enumerate(("E5", "G5", "A5", "C6"))])
    # Las que se perdieron: una nota por estrella, y el violonchelo.
    p.toca(42, 108, 54, 90, melodia("A3:1 C4:1 E4:1.5 D4:.5  C4:1 A3:1.6", 80, 9.2), expresion=((9.2, 70), (12, 120), (15.5, 60)))
    p.toca(8, 104, 82, 95, [(9.4 + i * .2, .8, m, 60 + i % 5 * 4) for i, m in enumerate((81, 84, 88, 93, 84, 88, 91, 96, 86, 89, 93, 98, 88, 91, 96, 100))])
    # Se dan la vuelta y se juntan: cuatro maderas y un golpe.
    p.toca(12, 106, 60, 50, [((10.2 + i * .5) / PULSO_S, .4, m, 84) for i, m in enumerate((60, 64, 67, 72))])
    # El camino, sitio a sitio: suena algo de cada mundo ya hecho.
    paso = (18.125 - 12.5) / 8 / PULSO_S
    sitios = [20 + paso * i for i in range(9)]
    p.toca(8, 106, 82, 75, [(t + j * paso / 3, .5, m + (0, 4, 7)[j], 74 + 3 * i - 6 * j) for i, (t, m) in enumerate(zip(sitios, (72, 74, 76, 77, 79, 81, 83, 84))) for j in range(3)])
    p.toca(45, 104, 60, 40, [(t, .4, m, 84) for t, m in zip(sitios, (48, 50, 52, 53, 55, 57, 59, 60, 60))])
    p.toca(21, 92, 40, 60, [(sitios[0], 1, m, 70) for m in (64, 67)])
    p.toca(59, 92, 56, 55, melodia("G4:.3 A4:.6", 76, sitios[1]))
    p.toca(73, 96, 70, 80, melodia("C6:.4 A5:.6", 72, sitios[2]))
    p.toca(14, 92, 80, 90, [(sitios[3], 1, 77, 60)])
    # La casa.
    p.toca(14, 104, 70, 90, [(29, 4, 84, 90), (29, 4, 76, 74)])
    p.toca(10, 108, 74, 80, melodia(CASA, 84, 29, 1))
    p.toca(71, 104, 54, 75, melodia(CASA, 74, 29.5))
    # Amanece.
    _tiembla(p, 32.6, 36, (59, 62, 67, 71), 74, (20, 118))
    p.toca(60, 104, 72, 85, melodia("C4:1 F4:.7 G4:1.7", 80, 32.6), expresion=((32.6, 60), (36, 125)))
    _rasga(p, 34.6, (55, 59, 62, 67, 71, 74, 79, 83, 86, 91, 95), .125, sube=3)
    # En marcha: el motivo, con toda la orquesta.
    _golpazo(p, 36, (36, 43, 48), 100)
    p.toca(60, 116, 74, 85, melodia("C4:.5 E4:.5 G4:.5 A4:2.5  C5:1 A4:1 G4:1 D5:1  D5:3 -:1", 98, 36, largo=12))
    p.toca(48, 112, 56, 80, melodia("E5:1 G5:1 C6:2  A5:1 C6:1 B5:2  D6:4", 86, 36, largo=12), expresion=((36, 118), (45, 118), (48, 50)))
    p.toca(56, 90, 50, 70, melodia("-:2 C5:.34 D5:.33 E5:1.33  -:2 A4:.5 B4:.5 G5:1", 82, 36, largo=8))
    p.toca(0, 92, 64, 40, [(36 + g * .5, .2, 38 if g % 2 == 0 else 70, 48 + 1.5 * g) for g in range(22)], tambor=True)
    p.toca(47, 106, 64, 70, [(36 + g, .8, 36 if g < 4 else 41 if g < 8 else 43, 70) for g in range(11)])
    _gaviota(p, 37, 44.8, v=74)
    a = p.ambiente
    _iris(p, 30)
    a.sigue(300, 900, [(0, .8), (5, .6), (8, 1), (11, .6), (20, .5), (24, .9), (30, .6)], .012)
    for t in (0, 3.6):
        a.pon(t, lumbre(4.2, int(t)), .05 if t < 1 else .035, .4)
    a.pon(9.3, lumbre(4.2, 7), .025, .5)
    a.pon(19.0, lumbre(2.8, 8), .025, .5)
    a.pon(5.2, silbido(3.4, 420, 700, 9), .035, -.5, 1.6)
    for i in range(4):
        a.cruza(2.08 + i * .625, rafaga(.4, i + 3, 700, 3000), .06, .6, -.5 + .3 * i)
        a.pon(2.5 + i * .625, papel(.22, i), .13, -.6 + .3 * i)
        a.pon(5.9 + i * .5, brillo(86 + 2 * i, (0, 7, 12)), .03, -.5 + .33 * i, 1.6)
        a.pon(10.05 + i * .5, papel(.35, i + 9), .14, -.5 + .33 * i)
        a.pon(10.45 + i * .5, golpe(1.7, i + 3), .06, -.5 + .33 * i)
    a.pon(4.6, gaviota(.95, 2), .08, .7, .8)
    a.pon(8.0, silbido(1.4, 1500, 700, 13), .025, .3, 1.4)
    a.pon(12.5, golpe(1.2, 3), .1, 0)
    a.pon(12.55, gota(72), .05, -.3, .3)
    a.pon(13.2, tranvia(), .05, -.1, .5)
    a.pon(13.9, rafaga(.8, 5, 400, 1600), .05, 0, .5)
    a.pon(14.6, hielo(2), .05, .1, 1)
    a.pon(18.125, brillo(84), .07, .3, 1.4)
    a.pon(20.8, pio(3, 1.0, 4), .06, .5, .4)
    a.pon(21.2, papel(.6, 40), .09, .1)
    a.pon(21.6, pajaro(5), .04, .7, 1.0)
    a.cruza(22.5, nieve_pisada(23, .3125), .1, -.3, .4)
    a.pon(22.85, gaviota(1.05, 2), .11, .4, .8)
    a.cruza(22.8, aleteo(12, .16), .07, .2, .8)
    a.pon(26.95, pio(5, 1.1, 5), .05, -.8, .8)
    a.pon(28.0, llamada(1.0, 4), .08, .6, 1.8)
    hablan(a, "final")
    return p


ESCENAS = {f.__name__.replace("_", "-"): f for f in (historia_puerto, historia_ciudad, historia_nubes, historia_glaciar, historia_final)}
