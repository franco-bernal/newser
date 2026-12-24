#!/bin/sh
# Rehace el modelo de Newser dentro del taller aislado y lo deja en web/. Los valores de fábrica están en fabrica.json.
set -e; D=/srv/taller3d/trabajo/editor; A=$(cd "$(dirname "$0")" && pwd); mkdir -p $D/sal; cp $A/*.py $A/fabrica.json $A/colores.json $D/; [ -f $D/base1.npz ] || /root/tools/taller-blender.sh editor/e1.py; chown -R taller3d: $D
/root/tools/taller-blender.sh editor/hornea.py -- $D/sal/ella.bin $D/sal/medidas.rs $D/sal/barras.json; gzip -9 -n -c $D/sal/ella.bin > $A/../web/datos/ella.nws; cp $D/sal/barras.json $A/../web/barras.json; ls -la $A/../web/datos
