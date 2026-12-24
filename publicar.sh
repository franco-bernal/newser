#!/bin/sh
# Copia Newser a la web personal. Después hay que hacer commit y push allá.
set -e; A=$(cd "$(dirname "$0")" && pwd)/web; F=/root/personal/web-personal/fbgdata; mkdir -p $F/app/newser $F/public/newser; cp $A/*.ts $A/*.tsx $A/*.css $A/*.json $F/app/newser/; cp $A/datos/* $F/public/newser/; chmod 644 $F/public/newser/*; echo listo
