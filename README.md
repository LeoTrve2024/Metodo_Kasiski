# 🔐 Método de Kasiski — Descifrador Vigenère

Aplicación web interactiva que descifra textos cifrados con **Vigenère** usando el **método de Kasiski**, mostrando cada paso del proceso.

## Cómo usar

1. Abre `index.html` en tu navegador (doble clic o arrastra al navegador).
2. Pega tu texto cifrado en el cuadro de texto.
3. Pulsa **"Analizar con Kasiski"**.
4. O pulsa **"Cargar ejemplo"** para ver una demostración con un mensaje pre-cifrado.

## Qué hace paso a paso

| Paso | Descripción |
|------|-------------|
| **0** | Normaliza el texto (mayúsculas, alfabeto español A-Z + Ñ, sin tildes) |
| **1** | **Examen de Kasiski**: busca secuencias repetidas de 3–5 letras, registra posiciones, distancias y MCD |
| **2** | **Longitud de clave**: analiza factores comunes de las distancias + Índice de Coincidencia |
| **3** | **Columnas**: divide el texto según la longitud de clave y aplica análisis de frecuencias (César) |
| **4** | **Resultado**: muestra la clave recuperada y el mensaje descifrado |

## Archivos

- `index.html` — Interfaz web
- `style.css` — Estilos
- `kasiski.js` — Lógica criptoanalítica
- `app.js` — Renderizado de la interfaz

## Alfabeto

Usa el **abecedario español de 27 letras**: `A B C D E F G H I J K L M N Ñ O P Q R S T U V W X Y Z`

Las vocales acentuadas se convierten a su forma simple (Á→A, É→E…), pero la **Ñ se mantiene**.

## Ejemplo incluido

- **Clave**: `SECRET`
- **Mensaje**: *"El cifrado Vigenère es un común método de cifrado que se repite cada vez que el texto se encripta"* (repetido 2 veces para generar secuencias Kasiski)

El texto repetido produce **15+ secuencias repetidas** visibles en el paso 1, con distancias múltiplos de 6.

## Requisitos

Solo un navegador moderno. No necesita instalación ni servidor.
