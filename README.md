# Invitación de boda · Liliana & Evin

Invitación digital web para la boda de **Liliana Candelaria García Melgar** y **Evin Samuel Dubón Herrera**.

- **Fecha:** sábado 30 de enero de 2027
- **Ceremonia:** 3:00 p. m. · Parroquia Santa Lucía, Suchitoto · [Maps](https://maps.app.goo.gl/DHoDtt2yEvVLz8QV9)
- **Recepción:** 4:30 p. m. · Restaurante Los Lechones de Lucía, Suchitoto · [Maps](https://maps.app.goo.gl/REjUx4bXaX9tQtLN8)
- **Dress code:** a comodidad de los invitados
- **Confirmaciones:** WhatsApp +503 6824 5853 y Google Sheet (pendiente)

## Cómo funciona

Un solo archivo, `index.html`, sin Supabase:

| Ruta | Qué muestra |
| --- | --- |
| `/` | Invitación general (sin nombre) |
| `/#i-XXXX` o `/?i=XXXX` | Invitación personalizada: nombre y pases del invitado |
| `/#admin` | Panel con PIN: invitados, textos y ajustes |

Mientras `API_URL` (al inicio del script) esté vacío, todo funciona en **modo demostración** y guarda en el navegador. Al conectar el Google Sheet, `API_URL` apunta al script de Apps Script y los datos se comparten entre todos.

PIN de demostración: novios `3001`, administrador `0130`. Los PIN reales se validarán en Apps Script, no en este archivo.

## Diseño

- Concepto **"Olivo y piedra"**: sobre con lacre dorado y etiqueta de pases, arco con nombres escritos a mano, papel crema con textura y flores grabadas.
- Paleta: crema `#F3ECDD`, papel `#FAF5EA`, olivo `#4F5A3F`, salvia `#A9B394`, piedra `#CFC5B4`, dorado viejo `#A0834F`.
- Tema oscuro "Noche de olivo", elegible desde Ajustes del panel.
- Fuentes: Mrs Saint Delafield, Gilda Display, Libre Caslon Text.

## Archivos pendientes

- `assets/fotos/`: 5 fotos: 1 principal (arco), 2 para la sección doble, 1 final y 1 para la polaroid de Nuestra historia.
- `assets/musica/cancion.mp3`: la canción, recortada desde el segundo que elijan.

## Pendientes

- [ ] Fotos y canción
- [x] Google Sheet con formato
- [x] Apps Script publicado y API_URL puesta
- [ ] Vista previa personalizada en WhatsApp (Netlify Edge Function)
- [ ] Publicar en Netlify

## Hoja de cálculo

[Boda Liliana & Evin · Invitados](https://docs.google.com/spreadsheets/d/1wCdjofMPKwCI9gzK6HZmjWHiM9Iw5GDM06iKfDaQ00Y/edit)

- **Resumen**: totales, avance, días restantes, últimas respuestas y quién falta.
- **Invitados**: una fila por invitación. El enlace se arma solo con la clave `sitio` de Textos.
- **Respuestas**: historial de cada confirmación.
- **Textos**: lo que muestra la invitación; el panel escribe aquí.

El código de Apps Script está en `apps-script/Codigo.gs`.
