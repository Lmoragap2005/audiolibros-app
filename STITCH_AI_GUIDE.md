# 🎨 Guía: Cómo Usar Google Stitch AI

> **Stitch AI** es una herramienta de Google Labs que convierte texto y bocetos en interfaces de usuario completas, y exporta el código listo para usar en tu proyecto.

---

## Paso 1: Acceder a Stitch

1. Abre tu navegador y ve a **stitch.withgoogle.com**
2. Inicia sesión con tu **cuenta de Google**
3. Haz clic en **"New Project"** para crear un proyecto nuevo

---

## Paso 2: Elige el Modo Correcto

| Modo | Modelo AI | Para qué |
|------|-----------|----------|
| Standard | Gemini 2.5 Flash | Prompts de texto rápidos |
| Experimental | Gemini 2.5 Pro | Subir imágenes y bocetos |

---

## Paso 3: Generar el Diseño

### Con Texto
Escribe en el chat algo como:
```
Diseña una pantalla de lector de audiolibros para móvil.
Fondo oscuro #090A0F, acento índigo #7C6FF7.
Barra superior con botón atrás y título del libro.
Zona de texto grande para el contenido del PDF.
Controles de audio flotantes al fondo (atrás, stop, play, adelante).
Estilo minimalista premium con glassmorphism.
```

### Con Imagen (modo Experimental)
1. Haz click en el ícono de adjuntar junto al cuadro de texto
2. Sube una captura de pantalla de la app actual
3. Escribe: "Rediseña esta pantalla con un estilo más moderno y premium"

---

## Paso 4: Exportar el Código

1. Selecciona la pantalla diseñada
2. Haz click en el ícono < > (código)
3. Copia el HTML/CSS o React generado
4. Pégamelo a mí y lo convierto a React Native

---

## Paso 5 (Avanzado): Conexión MCP con VS Code

1. En Stitch, ve a Settings → MCP Server
2. Copia la URL del servidor MCP
3. En VS Code agrega a settings.json:

```json
{
  "mcp.servers": {
    "stitch": {
      "url": "TU_URL_MCP_AQUÍ"
    }
  }
}
```

---

## Flujo de Trabajo Recomendado

```
Tu idea → Stitch AI genera UI → Exportas código → Me lo pegas → Yo lo integro a React Native
```
