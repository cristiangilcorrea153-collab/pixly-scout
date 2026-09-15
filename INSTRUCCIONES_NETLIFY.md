# Publicar Pixly Scout en Netlify

## 1. Variables de entorno

En Netlify abre `Project configuration → Environment variables` y agrega:

- `BRAVE_SEARCH_API_KEY`: API key de Brave Search. **Es la variable principal del modo recomendado.**
- `GOOGLE_PLACES_API_KEY`: opcional; se conserva como compatibilidad/fallback manual.

No configures `SEARCH_PROVIDER=google` si quieres maximizar volumen con el menor coste. Por defecto, si existe `BRAVE_SEARCH_API_KEY`, Pixly Scout usa Brave para descubrir empresas.

Si no existe `BRAVE_SEARCH_API_KEY`, la aplicación puede funcionar en modo demo. Si configuras `SEARCH_PROVIDER=google`, fuerza el modo Google.

## 2. Qué hace el modo optimizado

1. **Brave Place Search** es el proveedor principal de descubrimiento.
2. La búsqueda pide hasta 100 resultados en una sola consulta.
3. Se filtran y puntúan prospectos antes de cualquier enriquecimiento adicional.
4. El sitio web oficial se audita directamente; esto no consume una búsqueda Brave.
5. **WhatsApp se busca primero en el HTML del sitio oficial** (`wa.me`, `api.whatsapp.com` y patrones de teléfono).
6. Si faltan perfiles/contactos, la acción de análisis usa **una sola búsqueda web Brave combinada** para LinkedIn, Instagram, Facebook, email y WhatsApp.
7. Los resultados de descubrimiento se guardan en caché durante 12 horas para evitar pagar de nuevo por la misma consulta.
8. Google no se usa automáticamente cuando Brave falla: esto evita cargos inesperados. Google solo entra si se selecciona explícitamente `SEARCH_PROVIDER=google`.

## 3. Publicar desde GitHub + Netlify

Si el sitio ya está conectado a GitHub, **no subas un ZIP ni borres el repositorio**. Netlify debe seguir desplegando desde el repositorio `pixly-scout`.

Después de aceptar/mergear la rama de optimización en `main`, Netlify debería iniciar el deploy automáticamente si el repositorio ya está conectado.

Si necesitas hacerlo manualmente desde PowerShell:

```powershell
npm install
npm install -g netlify-cli
netlify login
netlify deploy --build --prod
```

## 4. Comprobación rápida después del deploy

1. Abre Pixly Scout.
2. Configura una búsqueda real, por ejemplo `clínicas` + una comuna.
3. Ejecuta **Buscar empresas**.
4. En la parte superior debería aparecer el consumo de sesión como `Brave Search 1` y `Google Places 0`.
5. Repite exactamente la misma búsqueda dentro de 12 horas: debería reutilizar caché y mostrar `Brave Search 0` para esa segunda ejecución.
6. Abre un prospecto con sitio web y comprueba si aparece WhatsApp cuando el sitio lo publica.
7. Solo usa **Analizar selección** para los prospectos realmente interesantes, porque esa acción puede consumir una búsqueda web Brave por empresa cuando faltan datos.

## 5. Coste y control

La arquitectura está diseñada para que el coste principal de descubrimiento sea una búsqueda Brave por consulta, no una búsqueda por empresa.

Evita lanzar muchas consultas idénticas: el caché de 12 horas ya protege contra repeticiones. Para aumentar cobertura, usa variantes del nicho, servicios, sinónimos y comunas distintas.

## 6. Dominio

En Netlify abre `Domain management → Add a domain → Add a domain you already own` y configura:

`scout.pixlyaimarketing.com`

Antes de modificar DNS, elimina o reemplaza el registro anterior de `scout` para evitar destinos simultáneos.
