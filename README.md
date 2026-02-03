# Mental Mess 🧠

Un juego de cartas digital basado en el juego de mesa "Mental Mess" - ¿Serás capaz de controlar el desorden mental?

## 🎮 Características

- **Juego completo** con todas las mecánicas del juego original
- **IA con 3 niveles de dificultad**: Fácil, Intermedio y Difícil
- **Efectos especiales** implementados (mirar, intercambiar, robar 3, etc.)
- **Diseño moderno** con gradientes, animaciones y efectos visuales
- **Responsive** - Funciona en móvil y escritorio
- **100% JavaScript vanilla** - Sin dependencias externas

## 🚀 Cómo Jugar

1. Abre `index.html` en tu navegador
2. Selecciona la dificultad de la IA
3. Haz clic en "Comenzar Juego"
4. ¡Disfruta!

### Reglas Básicas

- **Objetivo**: Formar la palabra "BRAIN" con cartas de 4 colores (amarillo, rosa, azul, verde)
- **Descarte**: Si tienes 5+ cartas, debes descartar la más alejada de la cuadrícula
- **MENTAL**: Cuando crees que tienes buena mano, di "MENTAL" para terminar el juego
- **Puntuación**: Gana quien tenga menos puntos al final

## 📁 Estructura del Proyecto

```
mental-mess/
├── index.html          # Página principal
├── css/
│   └── style.css       # Estilos del juego
├── js/
│   ├── card.js         # Sistema de cartas
│   ├── player.js       # Lógica de jugadores
│   ├── effects.js      # Efectos especiales
│   ├── ai.js           # Inteligencia artificial
│   ├── game.js         # Lógica principal
│   └── ui.js           # Interfaz de usuario
└── assets/
    └── images/         # Imágenes (futuro)
```

## 🤖 Niveles de IA

### Fácil 😊
- Decisiones aleatorias
- No recuerda cartas vistas
- Ideal para principiantes

### Intermedio 🤔
- Recuerda algunas cartas (50% probabilidad)
- Estrategia básica de descarte
- Intenta formar manos de bajo valor

### Difícil 🔥
- Memoria perfecta de cartas vistas
- Análisis de probabilidades
- Estrategia avanzada de descarte
- Uso óptimo de efectos especiales

## 🎨 Tecnologías Utilizadas

- HTML5
- CSS3 (Gradientes, Animaciones, Flexbox, Grid)
- JavaScript ES6+ (Clases, Async/Await, Módulos)

## 📱 Próximos Pasos: Conversión a App Móvil

Este proyecto está preparado para convertirse en una aplicación móvil usando **Capacitor**:

1. Instalar Capacitor
2. Configurar proyecto Android/iOS
3. Compilar APK/IPA
4. Publicar en Google Play Store / App Store

## 🎯 Efectos Especiales

- 👁️ **Mirar carta propia**: Ve una de tus cartas
- 👁️👁️ **Mirar carta ajena**: Ve una carta del oponente
- 🔄 **Intercambiar sin mirar**: Cambia cartas a ciegas
- 👁️🔄 **Mirar e intercambiar**: Varias variantes
- 🎯 **Robar 3 cartas**: Mira 3 cartas y ordénalas en el mazo
- 🚫 **Carta bloqueada**: No se puede descartar (penalización)

## 📝 Licencia

Proyecto educativo - Libre para uso personal

## 👨‍💻 Desarrollo

Desarrollado con **Antigravity AI** - Tu asistente de programación avanzado

---

¡Disfruta del juego y controla el desorden mental! 🧠✨
