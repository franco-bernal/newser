# Registro de parámetros

Qué deja cambiar cada editor y con qué barra lo hacemos nosotros. No lleva valores: los de fábrica están en `modelo/fabrica.json`. Se rehace con `python3 modelo/parametros.py`.

**Fuentes** (revisadas el 2026-12-24): Elden Ring, lista completa en [Elden Sliders](https://eldensliders.com/character-sliders/haoc2bz33e51xdtff03a9uaq); Dragon's Dogma 2, lista completa en [Mejoress](https://www.mejoress.com/character-creation-in-dragons-dogma-2/); Black Desert, [guía de Inven](https://www.inven.co.kr/webzine/news/?news=123689&site=black) y [guía oficial en Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=1385861248); MakeHuman, nombres de sus controles. De todos se tomó solo la lista de qué se puede cambiar; las barras son propias.

**Black Desert** no publica una lista de barras: marca más de 20 zonas en la cara y cada una se mueve, gira y agranda en tres ejes. Por eso aquí figura solo donde la guía nombra la zona.

**Resumen:** 154 parámetros registrados, 134 ya se pueden cambiar en Newser y 18 faltan.


## General

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Edad aparente / madurez | Elden Ring, MakeHuman | `madurez` |
| Rasgos marcados (énfasis de forma) | Elden Ring | `rasgos` |
| Equilibrio estético automático | Elden Ring | No hace falta: mezcla de otras barras; se logra a mano |
| Ancho de la cara | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `cara_ancho` |
| Largo de la cara | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `cara_largo` |
| Cara hacia adelante | Elden Ring, MakeHuman | `saliente` |
| Inclinación de los rasgos | Elden Ring | `inclina` |
| Formas base (ovalada, redonda, cuadrada…) | Black Desert, MakeHuman | No hace falta: se logran combinando ancho, largo y mandíbula |
| Mover, girar y agrandar cada zona a mano (más de 20 zonas) | Black Desert | **Falta**: tocar la cara y arrastrar |
| Lados distintos (sin simetría) | Black Desert, MakeHuman | **Falta**: simetría apagable |

## Frente

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Alto del cráneo | Dragon's Dogma 2, MakeHuman | `craneo_alto` |
| Ancho del cráneo | Dragon's Dogma 2, MakeHuman | `craneo_ancho` |
| Fondo del cráneo | Dragon's Dogma 2, MakeHuman | `craneo_fondo` |
| Alto de la frente | Black Desert, MakeHuman | `frente_alto` |
| Frente inclinada (profundidad) | Elden Ring, MakeHuman | `frente_plana` |
| Frente saliente | Elden Ring, MakeHuman | `frente` |
| Sienes | MakeHuman | `sienes` |
| Entrecejo | Elden Ring | `entrecejo` |

## Cejas

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Hueso: cuánto sale | Elden Ring, Dragon's Dogma 2, MakeHuman | `ceja_hueso` |
| Hueso: altura | Elden Ring, Dragon's Dogma 2 | `hueso_altura` |
| Hueso: parte interior | Elden Ring, Dragon's Dogma 2 | `hueso_dentro` |
| Hueso: parte exterior | Elden Ring, Dragon's Dogma 2 | `hueso_fuera` |
| Altura | Dragon's Dogma 2, Black Desert, MakeHuman | `ceja_altura` |
| Inclinación | Dragon's Dogma 2, MakeHuman | `ceja_inclinacion` |
| Arco o curva | Dragon's Dogma 2, Black Desert | `ceja_arco` |
| Grosor | Dragon's Dogma 2, Black Desert | `ceja_grosor` |
| Separación | Dragon's Dogma 2 | `ceja_separacion` |
| Largo | Black Desert | `ceja_largo` |
| Dibujo de la ceja (modelos) | Elden Ring, Dragon's Dogma 2, Black Desert | **Falta**: varios dibujos de ceja |

## Ojos

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Tamaño | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `ojo_tamano` |
| Largo | Dragon's Dogma 2, Black Desert | `ojo_largo` |
| Apertura | MakeHuman | `ojo_apertura` |
| Apertura interior, centro y exterior | MakeHuman | `ojo_abre_dentro`, `ojo_abre_centro`, `ojo_abre_fuera` |
| Inclinación | Elden Ring, Dragon's Dogma 2, Black Desert | `ojo_inclinacion` |
| Separación | Elden Ring, Black Desert, MakeHuman | `ojo_separacion` |
| Altura | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `ojo_altura` |
| Profundidad | Dragon's Dogma 2, Black Desert, MakeHuman | `ojo_fondo` |
| Esquina interior | MakeHuman | `ojo_esq_dentro` |
| Esquina exterior | Black Desert, MakeHuman | `ojo_esq_fuera` |
| Epicanto (pliegue interior asiático) | MakeHuman | `epicanto` |
| Párpado lleno | Black Desert, MakeHuman | `parpado` |
| Doble párpado | MakeHuman | `doble_parpado` |
| Altura del pliegue | MakeHuman | `pliegue_altura` |
| Bolsita bajo el ojo | MakeHuman | `ojera` |
| Ojera hundida | MakeHuman | `ojera_hundida` |
| Entrecerrar cada ojo | Dragon's Dogma 2 | **Falta**: como gesto por lado |
| Tamaño del iris | Elden Ring, Dragon's Dogma 2, Black Desert | `a_iris` |
| Tamaño de la pupila | Dragon's Dogma 2, Black Desert | `a_pupila` |
| Color del iris | Elden Ring, Dragon's Dogma 2, Black Desert | color Ojos |
| Un color por ojo | Elden Ring, Dragon's Dogma 2, Black Desert | **Falta**: color por lado |
| Color del blanco del ojo | Elden Ring, Dragon's Dogma 2 | **Falta** |

## Nariz

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Tamaño general | Elden Ring | `nariz_tamano` |
| Posición vertical | Elden Ring, MakeHuman | `nariz_altura` |
| Largo | Elden Ring, Dragon's Dogma 2, MakeHuman | `nariz_largo` |
| Cuánto sobresale | Elden Ring, MakeHuman | `nariz_saliente` |
| Altura del puente | Elden Ring, Dragon's Dogma 2, MakeHuman | `nariz_puente` |
| Ancho del puente | Elden Ring, Dragon's Dogma 2, MakeHuman | `nariz_puente_ancho` |
| Curva del puente, arriba | Elden Ring, Dragon's Dogma 2, MakeHuman | `giba_alta` |
| Curva del puente, abajo | Elden Ring, Dragon's Dogma 2, MakeHuman | `giba_baja` |
| Punta hacia arriba (ángulo) | Elden Ring, Dragon's Dogma 2, MakeHuman | `nariz_punta` |
| Ancho de la punta | MakeHuman | `punta_ancho` |
| Punta afilada | Dragon's Dogma 2 | `punta_filo` |
| Ancho de las alas | Elden Ring, Dragon's Dogma 2, MakeHuman | `nariz_ancho` |
| Tamaño de las fosas | Elden Ring, Dragon's Dogma 2, MakeHuman | `fosa_tamano` |
| Altura e inclinación de las alas | Elden Ring, Dragon's Dogma 2, MakeHuman | `fosa_altura` |
| Tabique | MakeHuman | `tabique` |

## Mejillas

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Pómulo: volumen | Elden Ring, Black Desert, MakeHuman | `pomulos` |
| Pómulo: altura | Elden Ring, Dragon's Dogma 2, MakeHuman | `pomulo_altura` |
| Pómulo: ancho | Elden Ring, Dragon's Dogma 2 | `pomulo_ancho` |
| Pómulo: hacia adelante | Elden Ring | `pomulo_saliente` |
| Mejillas llenas | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `mejillas` |
| Cachetes | Dragon's Dogma 2, Black Desert | `cachetes` |
| Manzana de la mejilla (frente) | Dragon's Dogma 2, Black Desert | `manzana` |
| Hueco bajo el pómulo | Elden Ring, Dragon's Dogma 2 | `mejilla_hundida` |
| Mejilla baja | Black Desert | `mejilla_baja` |
| Mejilla de costado | Dragon's Dogma 2, Black Desert | `mejilla_lado` |
| Junto a la nariz | MakeHuman | `mejilla_dentro` |
| Hoyuelos | MakeHuman | `hoyuelos` |
| Surco de la sonrisa | Black Desert, MakeHuman | `surco_nasal` |

## Boca

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Ancho | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `boca_ancho` |
| Altura | Elden Ring, Dragon's Dogma 2, MakeHuman | `boca_altura` |
| Labios hacia adelante | Elden Ring, Dragon's Dogma 2, MakeHuman | `boca_adelante` |
| Comisuras hacia arriba | Elden Ring, Dragon's Dogma 2, MakeHuman | `comisuras` |
| Comisuras hundidas | MakeHuman | `comisura_fondo` |
| Labio superior: grosor | Elden Ring, Dragon's Dogma 2, MakeHuman | `labio_sup` |
| Labio superior: volumen | Elden Ring, MakeHuman | `labio_sup_vol` |
| Labio superior: ancho | MakeHuman | `labio_sup_ancho` |
| Labio inferior: grosor | Elden Ring, Dragon's Dogma 2, MakeHuman | `labio_inf` |
| Labio inferior: volumen | Elden Ring, MakeHuman | `labio_inf_vol` |
| Labio inferior: ancho | MakeHuman | `labio_inf_ancho` |
| Arco de Cupido | MakeHuman | `cupido` |
| Ancho del arco | MakeHuman | `cupido_ancho` |
| Surco entre nariz y labio | MakeHuman | `filtrum` |
| Distancia al mentón | Elden Ring | `boca_menton` |
| Mordida | Elden Ring, Dragon's Dogma 2 | `mordida` |
| Boca inclinada hacia un lado | Elden Ring | **Falta**: necesita simetría apagable |

## Mandíbula y mentón

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Ancho de la mandíbula | Elden Ring, Dragon's Dogma 2, MakeHuman | `mandibula` |
| Altura del ángulo | Dragon's Dogma 2 | `mand_altura` |
| Mandíbula definida | Elden Ring, Dragon's Dogma 2 | `mand_filo` |
| Mandíbula hacia adelante | Elden Ring, Dragon's Dogma 2, MakeHuman | `mand_saliente` |
| Ancho del mentón | Elden Ring, Dragon's Dogma 2, MakeHuman | `menton_ancho` |
| Largo del mentón | Elden Ring, Dragon's Dogma 2, MakeHuman | `menton_largo` |
| Mentón hacia adelante | Elden Ring, Dragon's Dogma 2, MakeHuman | `menton_adelante` |
| Mentón en punta | Elden Ring, Dragon's Dogma 2, MakeHuman | `menton_punta` |
| Tamaño del mentón | Elden Ring | `menton_tamano` |
| Surco bajo el labio | Elden Ring | `menton_surco` |
| Mentón partido | MakeHuman | `menton_partido` |
| Papada | Dragon's Dogma 2, MakeHuman | `papada` |

## Orejas

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Punta de elfa | Dragon's Dogma 2, MakeHuman | `oreja_punta` |
| Tamaño | Dragon's Dogma 2, MakeHuman | `oreja_tamano` |
| Largo | MakeHuman | `oreja_largo` |
| Separadas de la cabeza | Dragon's Dogma 2, MakeHuman | `oreja_abre` |
| Inclinación | Dragon's Dogma 2, MakeHuman | `oreja_gira` |
| Altura | MakeHuman | `oreja_altura` |
| Lóbulo | Dragon's Dogma 2, MakeHuman | `oreja_lobulo` |

## Piel y maquillaje

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Color de piel | Elden Ring, Dragon's Dogma 2, Black Desert | color Piel |
| Brillo de la piel | Elden Ring, Dragon's Dogma 2, Black Desert | `a_brillo` |
| Poros | Elden Ring | `a_poros` |
| Pecas | propio | `a_pecas` |
| Ojeras (color) | Elden Ring | `a_ojeras` |
| Rubor | Elden Ring, Black Desert | `a_rubor` |
| Sombra de ojos | Elden Ring, Dragon's Dogma 2, Black Desert | `a_sombra` |
| Labial: intensidad | Elden Ring, Black Desert | `a_labial` |
| Labial: brillo | Black Desert | `a_labbrillo` |
| Delineador (arriba y abajo) | Elden Ring, Black Desert | **Falta**: grosor y color del delineado |
| Largo de las pestañas | Elden Ring, Black Desert | **Falta** |
| Arrugas de frente, ojos y sonrisa | Dragon's Dogma 2, Black Desert | **Falta**: con la textura de piel |
| Tatuajes y marcas | Elden Ring, Dragon's Dogma 2, Black Desert | **Falta** |

## Pelo

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Peinado | Elden Ring, Dragon's Dogma 2, Black Desert | **Falta**: hoy hay uno |
| Largo de adelante, costado y arriba | Black Desert | **Falta** |
| Volumen y ondas | Black Desert | **Falta** |
| Color | Elden Ring, Dragon's Dogma 2, Black Desert | color Pelo |
| Raíz oscura | Elden Ring, Dragon's Dogma 2 | `a_raiz` |
| Brillo | Elden Ring, Dragon's Dogma 2 | `a_pelobrillo` |

## Cuerpo

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Tamaño de la cabeza | Elden Ring, Dragon's Dogma 2 | `cabeza` |
| Grosor del cuello | Dragon's Dogma 2, Black Desert, MakeHuman | `cuello_grueso` |
| Largo del cuello | Dragon's Dogma 2, MakeHuman | `cuello_largo` |
| Ancho de hombros | Dragon's Dogma 2, Black Desert | `hombros` |
| Ancho del torso | Dragon's Dogma 2 | `torso` |
| Largo del torso | Dragon's Dogma 2 | **Falta** |
| Busto | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `busto` |
| Cintura | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `cintura` |
| Cadera | Dragon's Dogma 2, Black Desert, MakeHuman | `cadera` |
| Glúteos | Dragon's Dogma 2, MakeHuman | `gluteos` |
| Altura de los glúteos | propio | `gluteos_alto` |
| Musculatura | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | **Falta** |
| Postura y forma de caminar | Dragon's Dogma 2 | **Falta**: hoy son poses fijas |

## Brazos y piernas

| Parámetro | Lo tienen | Nuestra barra |
|---|---|---|
| Grosor de los brazos | Elden Ring, Dragon's Dogma 2, Black Desert, MakeHuman | `brazos` |
| Largo de los brazos | Dragon's Dogma 2, MakeHuman | **Falta** |
| Manos | Black Desert | `manos` |
| Largo de las piernas (estatura) | Dragon's Dogma 2, Black Desert, MakeHuman | `piernas_largo` |
| Muslos | Dragon's Dogma 2, MakeHuman | `muslos` |
| Pantorrillas | Dragon's Dogma 2, Black Desert, MakeHuman | `pantorrillas` |
| Pies | Black Desert | `pies` |
