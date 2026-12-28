"""Cómo suena cada lugar: una pista en bucle, aparte de la música.

Duran distinto que los temas, así que nunca coinciden igual dos veces. En el
juego suenan durante la partida y, en el mapa, al mirar ese mundo.
"""
import tempfile
from pathlib import Path

import numpy as np

from motor import HZ, Ambiente, escribe, nota, sonoridad
from sonidos import *


class Lugar:
    def __init__(self, nombre, dura):
        self.nombre, self.dura, self.ambiente = nombre, dura, Ambiente(dura, True)

    def exporta(self, destino):
        onda = self.ambiente.onda
        with tempfile.TemporaryDirectory() as t:
            sube = min(10 ** ((-24 - sonoridad(onda, Path(t))) / 20), 0.84 / np.abs(onda).max())
        escribe(onda * sube, destino / f"{self.nombre}.mp3", True)
        print(f"{self.nombre}: {self.dura:.1f} s, {20 * np.log10(sube):+.1f} dB")
        return onda * sube


def puerto():
    """Olas que rompen, gaviotas, la campana de la boya, un barco y las cuerdas que crujen."""
    lugar = Lugar("ambiente-puerto-base", 47)
    a = lugar.ambiente
    a.ruido(140, 900, lambda t: 0.45 + 0.55 * np.sin(np.pi * ((t * 7) % 1)) ** 2, 0.02)
    for i in range(7):
        a.cruza(i * 47 / 7 + 0.6, grabado(122, 57 + i % 3 * 3, 6), 0.16, -0.7 + (i % 2) * 0.5, 0.1 + (i % 2) * 0.6)
    a.pon(3, llamada(1.0), .15, -.55, .7)
    a.pon(11.5, gaviota(1.1), .12, .6, .7)
    a.pon(20, llamada(1.12, 5), .10, .75, 1.0)
    a.pon(31, gaviota(.95, 4), .15, -.2, .7)
    a.pon(33.4, gaviota(1.15, 2), .09, .5, .8)
    a.pon(41, llamada(.92, 6), .13, .3, .8)
    for t in (7, 8.7, 25, 26.7, 38):
        a.pon(t, campana(nota("G5")), .06, .4, 1.2)
    a.pon(15, sirena((nota("C3"), nota("G3")), 2.6), .16, -.5, 1.8)
    for i, t in enumerate((5.4, 18.6, 28.8, 36.5, 44.6)):
        a.pon(t, cuerda(.8, i), .05, (-1) ** i * .4, .3)
    return lugar


def ciudad():
    """Coches que pasan, bocinas, el tranvía, el semáforo, una bici y gorriones."""
    lugar = Lugar("ambiente-ciudad-base", 43)
    a = lugar.ambiente
    a.ruido(60, 380, lambda t: 0.75 + 0.25 * np.sin(2 * np.pi * t * 4), 0.022)
    for i, (t, tono) in enumerate(((0.5, 1), (5.2, .8), (8, 1.15), (14, .9), (17.5, 1.05), (22.5, .75), (28, 1.1), (30.2, .95), (36, 1.0), (39.4, .85))):
        lado = (-1) ** i
        a.cruza(t, coche(3.4, tono, i), .16, -.9 * lado, .9 * lado)
    a.pon(3.7, claxon((60, 64)), .09, .6, .6)
    a.pon(15.6, claxon((67, 72), 1), .08, -.7, .6)
    a.pon(31.4, claxon((62, 67), 3), .08, .4, .6)
    a.pon(31.1, frenazo(), .035, .4, .5)
    a.pon(10.6, tranvia(), .10, -.3, .5)
    a.cruza(11.6, tren(6, .52), .16, -.8, .8)
    for t in (19.8, 34):
        a.pon(t, semaforo(6), .022, .55, .2)
    a.pon(25.5, timbre_bici(88), .06, -.4, .3)
    a.pon(40.6, timbre_bici(91), .05, .5, .3)
    for i, t in enumerate((2.2, 13, 21, 26.8, 37.6)):
        a.pon(t, pajaro(i), .035, (-1) ** i * .7, .4)
    return lugar


def nubes():
    """Viento alto que va y viene, pájaros, campanillas y un aleteo que cruza."""
    lugar = Lugar("ambiente-nubes-base", 45)
    a = lugar.ambiente
    a.ruido(250, 1100, lambda t: 0.4 + 0.6 * np.sin(np.pi * ((t * 5) % 1)) ** 2, 0.022)
    for i, t in enumerate((2, 13, 24, 35)):
        a.pon(t, silbido(5.5, 380 + 30 * i, 760, i), .05, (-1) ** i * .6, 1.2)
        a.cruza(t + 4, rafaga(3.4, i), .09, -.8 * (-1) ** i, .8 * (-1) ** i)
    azar = np.random.default_rng(11)
    for t0 in (6, 19, 30, 41):
        for i in range(8):
            a.pon(t0 + i * .15 + azar.uniform(0, .09), campana(nota(azar.choice(["C6", "D6", "E6", "G6", "A6", "C7"])), 1.6, ((1, 1), (2.76, .3), (5.4, .1))), .03, azar.uniform(-.8, .8), 1.4)
    for i, t in enumerate((1, 9.5, 16.5, 22.6, 28.4, 38.5)):
        a.pon(t, pajaro(i + 3), .06, (-1) ** i * .7, .9)
    for t, lado in ((11, 1), (33, -1)):
        a.cruza(t, aleteo(12, .15), .10, -.9 * lado, .9 * lado)
        a.pon(t + 1, gaviota(1.2, 2), .05, .3 * lado, 1.6)
    return lugar


def glaciar():
    """Ventisca que silba, hielo que cruje a lo lejos, gotas en una cueva y pasos en la nieve."""
    lugar = Lugar("ambiente-glaciar-base", 49)
    a = lugar.ambiente
    a.ruido(300, 900, lambda t: 0.35 + 0.65 * np.sin(np.pi * ((t * 4) % 1)) ** 2, 0.022)
    for i, t in enumerate((1, 12, 24, 37)):
        a.pon(t, silbido(8, 330, 620 + 50 * i, i + 20), .08, (-1) ** i * .6, 1.6)
        a.cruza(t + 2, rafaga(5, i + 9, 300, 1700), .08, -.7, .7)
    for i, t in enumerate((5.5, 6.0, 18.2, 27.4, 27.7, 28.4, 40.5, 46)):
        a.pon(t, hielo(i), .17, (-.8, .5, -.2, .7)[i % 4], 2.2)
    for i, t in enumerate((3, 9.6, 10.1, 15.4, 21, 21.6, 31, 34.2, 43.5, 44)):
        a.pon(t, gota(nota(("G5", "C6", "E6", "A5", "D6")[i % 5])), .08, (-1) ** i * .5, 1.8)
    a.cruza(32, nieve_pisada(8, .42), .09, -.6, .5)
    return lugar


AMBIENTES = {f"ambiente-{f.__name__}": f for f in (puerto, ciudad, nubes, glaciar)}
