// Clase Card - Representa una carta del juego
class Card {
    constructor(color, number, effect = null) {
        this.color = color; // 'yellow', 'pink', 'blue', 'green'
        this.number = number; // 1-13
        this.effect = effect; // null o tipo de efecto
        this.id = `${color}-${number}-${Math.random().toString(36).substr(2, 9)}`;
    }

    // Obtener el valor de la carta para puntuación
    getValue() {
        return this.number;
    }

    // Verificar si la carta tiene efecto especial
    hasEffect() {
        return this.effect !== null;
    }

    // Obtener el emoji del efecto
    getEffectIcon() {
        const effectIcons = {
            'peek-own': '👁️',
            'peek-other': '👁️👁️',
            'swap-blind': '🔄',
            'peek-swap-other': '👁️🔄',
            'peek-swap-own': '👁️🔄👁️',
            'peek-swap-other-blind': '👁️🔄',
            'draw-three': '🎯',
            'blocked': '🚫'
        };
        return effectIcons[this.effect] || '';
    }

    // Obtener descripción del efecto
    getEffectDescription() {
        const descriptions = {
            'peek-own': 'Miras una carta tuya',
            'peek-other': 'Miras una carta de otro jugador',
            'swap-blind': 'Cambias una carta tuya por una de otro jugador (sin mirar)',
            'peek-swap-other': 'Miras carta de otro jugador y la cambias por una tuya sin mirarla',
            'peek-swap-own': 'Miras tu carta y la cambias de posición con otra tuya sin mirar',
            'peek-swap-other-blind': 'Miras carta de otro jugador y la cambias de posición con otra suya sin mirar',
            'draw-three': 'Robas 3 cartas, las miras y las ordenas sobre el mazo',
            'blocked': 'Esta carta no se puede descartar este turno'
        };
        return descriptions[this.effect] || '';
    }

    // Crear elemento HTML de la carta
    createCardElement(faceUp = false, clickable = true) {
        const cardDiv = document.createElement('div');
        cardDiv.className = 'card';
        cardDiv.dataset.cardId = this.id;

        if (faceUp) {
            cardDiv.classList.add(`card-${this.color}`);

            const numberSpan = document.createElement('span');
            numberSpan.className = 'card-number';
            numberSpan.textContent = this.number;
            cardDiv.appendChild(numberSpan);

            if (this.hasEffect()) {
                const effectSpan = document.createElement('span');
                effectSpan.className = 'card-effect';
                effectSpan.textContent = this.getEffectIcon();
                cardDiv.appendChild(effectSpan);
            }
        } else {
            cardDiv.classList.add('card-back');
            cardDiv.textContent = '🎴';
        }

        if (!clickable) {
            cardDiv.style.cursor = 'default';
        }

        return cardDiv;
    }

    // Clonar la carta
    clone() {
        return new Card(this.color, this.number, this.effect);
    }
}

// Crear un mazo completo
function createDeck() {
    const deck = [];
    const colors = ['yellow', 'pink', 'blue', 'green'];

    // Efectos especiales distribuidos
    const specialEffects = [
        'peek-own', 'peek-own', 'peek-other', 'peek-other',
        'swap-blind', 'swap-blind', 'peek-swap-other', 'peek-swap-own',
        'peek-swap-other-blind', 'draw-three', 'draw-three'
    ];

    let effectIndex = 0;

    // Crear cartas normales (1-13 por cada color)
    for (let color of colors) {
        for (let number = 1; number <= 13; number++) {
            // Algunas cartas tienen efectos especiales
            let effect = null;

            // Distribuir efectos en cartas específicas
            if (effectIndex < specialEffects.length && Math.random() < 0.15) {
                effect = specialEffects[effectIndex];
                effectIndex++;
            }

            deck.push(new Card(color, number, effect));
        }
    }

    return deck;
}

// Mezclar el mazo
function shuffleDeck(deck) {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}
