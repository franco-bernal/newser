# Newser

Taller de personajes 3D en el navegador: barras de rostro y cuerpo, colores, gestos, poses, vistas (color, gris, malla, huesos), modelos guardados y JSON. Motor propio, sin bibliotecas: TypeScript y WebGL2. En línea en `/newser` de la web personal (pide sesión).

- `web/`: el programa. `modelo.ts` (lee el modelo y aplica las barras), `sombra.ts` (sombreadores), `poses.ts`, `fisica.ts` (pelo: 48 mechones madre de 10 nudos; falda: tela de 11 por 104 puntos; ambos chocan con cápsulas medidas en el cuerpo), `newser.ts` (pantalla y dibujo), `datos/ella.nws` (modelo comprimido).
- `web/foto.ts` y `web/ajuste.ts`: pestaña Foto. `web/rostro.ts` encuentra la cara y pone los puntos solo (si no puede, pide tocar los dos ojos), la persona los corrige y `calza` no persigue los puntos uno a uno: mide en qué se distingue esa cara de la humana promedio, le da esa diferencia a la nuestra (mínimos cuadrados, cada barra con su tope) y vuelve atrás si la piel se dobla; `colores` toma piel, labios, ojos, cejas y pelo. Sin bibliotecas; la foto no sale del aparato ni se guarda. Solo forma y colores: la foto no se pega sobre la cara. Pide confirmar que es propia o de una persona adulta que dio permiso.
- `web/malla.ts`: la malla de la foto. El reconocedor da 187 puntos; las barras hacen lo grueso y lo que falta se reparte por la cara con una superficie suave (`extiende`). Se guarda en el JSON como `malla` (centésimas de milímetro) y la barra «Parecido» la mezcla con la cara anterior. La correspondencia con nuestros vértices está en `web/malla.json` y se rehace con `reconocedor/base.mjs`, `mpbase.mjs` y `corresponde.py`.
- `reconocedor/`: cómo se entrena el reconocedor (Rust, 5 minutos). `baja.py` junta retratos oficiales de la NASA (dominio público), `marca.mjs` les pone puntos con el detector de Google solo como referencia para entrenar y medir, `datos.py` los prepara y `src/main.rs` entrena `rostro.nws` (1,3 MB). Medido el 2026-12-24 en caras que no vio: 40 de 40 encontradas con la primera versión (43 puntos); la actual, de 187, tiene un error medio de 2,8 % de la distancia entre ojos en 110 caras que no vio. En Newser no va nada de Google: ni código ni pesos. Las fotos no se guardan en el repositorio.
- `modelo/`: cómo se fabrica. `motor.py` define cada barra (`BARRAS`) y gesto (`GESTOS`); `hornea.py` arma ropa, pelo, ojos y barras; `fabrica.json` son los valores de fábrica (de -1 a 1). Rehacer: `modelo/hornea.sh`.
- `PARAMETROS.md`: registro de los parámetros que usan Elden Ring, Dragon's Dogma 2, Black Desert y MakeHuman, y nuestra barra para cada uno (`modelo/parametros.py`). `modelo/barras2.py` tiene las barras que salieron de ahí.
- `personajes/`: los JSON que va mandando Franco.
- `prueba/`: servidor y capturas sin compilar. `publicar.sh` copia a la web.

**Nuevo valor de fábrica:** el JSON que copia el programa trae las barras de -100 a 100. Dividir por 100, ponerlas en `modelo/fabrica.json`, los colores en `modelo/colores.json`, correr `hornea.sh`, cambiar `?v=` en `newser.ts` y publicar.

**Origen:** la malla base es «Human Base Meshes» 1.4.1 de Blender Studio, dominio público (CC0). No se usa nada de MetaHuman, Humanoit, MakeHuman ni GNM.

**Límites:** las barras son libres (de -600 a 600) aunque la piel se doble; se acortan solo donde un tramo tendría grosor bajo cero. Se mantienen tres topes a propósito, en `TOPE` (`modelo/barras2.py`): cabeza grande y piernas cortas (proporciones de niña) y el máximo de pecho, cadera y glúteos. Siempre con el traje puesto. El JSON se recorta a esos valores. Los brazos se abren solos para no atravesar el cuerpo ni la falda (`contorno` en `poses.ts`).

**Pendiente:** llevar el personaje terminado a Spark sin las barras (solo la forma final), piel con más detalle, ropa propia, armadura y espada.
