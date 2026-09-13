# Publicar Pixly Scout en Netlify desde PowerShell

## 1. Preparar la carpeta

1. Descarga y descomprime `pixly-scout-netlify.zip`.
2. Abre la carpeta descomprimida.
3. Haz clic en la barra de dirección del Explorador de archivos.
4. Escribe `powershell` y presiona Enter.

## 2. Instalar y conectar Netlify

Ejecuta estos comandos, uno por uno:

```powershell
npm install
npm install -g netlify-cli
netlify login
```

El último comando abrirá el navegador para autorizar tu cuenta de Netlify.

## 3. Crear el proyecto

Ejecuta:

```powershell
netlify init
```

Selecciona:

- `Create & configure a new site`
- Equipo: `Pixly Ai`
- Nombre sugerido: `pixly-scout`
- Build command: `pnpm build`
- Publish directory: `.next`

## 4. Guardar la clave de Google de forma segura

En Netlify abre el nuevo proyecto y entra en:

`Project configuration → Environment variables → Add a variable`

Agrega:

- Key: `GOOGLE_PLACES_API_KEY`
- Value: la clave creada en Google Cloud

No publiques la clave ni la envíes por correo o chat.

## 5. Publicar

Regresa a PowerShell y ejecuta:

```powershell
netlify deploy --build --prod
```

Cuando finalice, Netlify mostrará la dirección pública del proyecto.

## 6. Conectar el subdominio

En Netlify abre:

`Domain management → Add a domain → Add a domain you already own`

Escribe:

`scout.pixlyaimarketing.com`

Antes de modificar DNS, elimina o reemplaza el registro anterior de `scout` para evitar que existan dos destinos simultáneos.
