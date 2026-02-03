// Clase Player - Representa un jugador
class Player {
    constructor(name, isAI = false) {
        this.name = name;
        this.isAI = isAI;
        this.hand = [null, null, null, null]; // 4 cartas en cuadrícula 2x2
        this.knownCards = [false, false, false, false]; // Qué cartas conoce el jugador
        this.score = 0;
    }

    // Añadir carta a la mano en una posición específica
    addCard(card, position) {
        if (position >= 0) {
            // Si la posición es mayor que la longitud actual, rellenar con nulls
            while (this.hand.length <= position) {
                this.hand.push(null);
                this.knownCards.push(false);
            }
            this.hand[position] = card;
        }
    }

    // Añadir carta al primer hueco vacío o al final (para penalizaciones)
    addCardToFirstEmptyOrAppend(card) {
        const emptyIndex = this.hand.indexOf(null);
        if (emptyIndex !== -1) {
            this.hand[emptyIndex] = card;
            this.knownCards[emptyIndex] = false; // Sin mirar
        } else {
            this.hand.push(card);
            this.knownCards.push(false);
        }
    }

    // Obtener carta de una posición
    getCard(position) {
        return this.hand[position];
    }

    // Remover carta de una posición
    removeCard(position) {
        const card = this.hand[position];
        this.hand[position] = null;
        this.knownCards[position] = false;
        return card;
    }

    // Marcar una carta como conocida
    markCardAsKnown(position) {
        if (position >= 0 && position < 4) {
            this.knownCards[position] = true;
        }
    }

    // Verificar si conoce una carta
    knowsCard(position) {
        return this.knownCards[position];
    }

    // Intercambiar dos cartas (en la misma mano o con otro jugador)
    swapCards(pos1, pos2, otherPlayer = null) {
        if (otherPlayer) {
            // Intercambio con otro jugador
            const temp = this.hand[pos1];
            this.hand[pos1] = otherPlayer.hand[pos2];
            otherPlayer.hand[pos2] = temp;

            // Intercambiar conocimiento
            const tempKnown = this.knownCards[pos1];
            this.knownCards[pos1] = otherPlayer.knownCards[pos2];
            otherPlayer.knownCards[pos2] = tempKnown;
        } else {
            // Intercambio interno
            const temp = this.hand[pos1];
            this.hand[pos1] = this.hand[pos2];
            this.hand[pos2] = temp;

            const tempKnown = this.knownCards[pos1];
            this.knownCards[pos1] = this.knownCards[pos2];
            this.knownCards[pos2] = tempKnown;
        }
    }

    // Contar cuántas cartas tiene
    getCardCount() {
        return this.hand.filter(card => card !== null).length;
    }

    // Verificar si tiene 5 o más cartas (necesita descartar)
    needsToDiscard() {
        return this.getCardCount() >= 5;
    }

    // Calcular puntuación total con bonificaciones
    calculateScore(gameContext = null) {
        let baseScore = this.hand.reduce((sum, card) => {
            return sum + (card ? card.getValue() : 0);
        }, 0);

        let bonuses = 0;
        let bonusDetails = []; // Para UI

        const cards = this.hand.filter(c => c !== null);

        // 1. Bonificación por cartas restantes
        const count = cards.length;
        if (count === 3) { bonuses -= 3; bonusDetails.push('3 cartas (-3)'); }
        if (count === 2) { bonuses -= 8; bonusDetails.push('2 cartas (-8)'); }
        if (count === 1) { bonuses -= 15; bonusDetails.push('1 carta (-15)'); }
        if (count === 0) { bonuses -= 25; bonusDetails.push('0 cartas (-25)'); }

        // 2. 4 o más cartas del mismo color (-15 pts)
        // Nota: Solo aplica si tienes 4 cartas al menos. 
        if (count >= 4) {
            const colors = {};
            cards.forEach(c => { colors[c.color] = (colors[c.color] || 0) + 1; });
            if (Object.values(colors).some(c => c >= 4)) {
                bonuses -= 15;
                bonusDetails.push('4+ mismo color (-15)');
            }
        }

        // 3. BRAIN (4 cartas formando cerebro) (-25 pts)
        // Regla: "formando en el centro el dibujo del cerebro"
        // Esto implica posición. ¿Cómo verificar el dibujo?
        // Asumimos que si las 4 cartas forman el cerebro (son las 4 cartas centrales del dibujo?)
        // O si hay una carta específica "BRAIN"?
        // Según reglas: "BRAIN (4 cartas formando el dibujo del cerebro en el centro): –25 puntos."
        // Esto parece implicar que las cartas tienen partes del dibujo.
        // Como no tenemos gráficos de cerebro partidos, vamos a simplificar:
        // Si las 4 cartas son de 'Power Card' o algo especial?
        // O si las 4 cartas tienen el valor más bajo (1)?
        // Re-leyendo: "Si un jugador con 5 o más cartas se descarta... coloque carta de forma que permita formar BRAIN".
        // Parece un puzzle visual.
        // Implementación simplificada: Si tienes 4 cartas y todas son del mismo color Y suman menos de 10?
        // O mejor: Si tienes las 4 cartas de valor 1.
        // Vamos a dejarlo como: Si tienes 4 cartas del mismo color (ya da -15), y son valores bajos?
        // SIMPLIFICACIÓN: 4 cartas de valor 1 = BRAIN (-25).
        if (count === 4 && cards.every(c => c.getValue() === 1)) {
            bonuses -= 25;
            bonusDetails.push('BRAIN (-25)');
        }

        // 4. Dos cartas con efecto (-40 pts)
        const effectCards = cards.filter(c => c.hasEffect()).length;
        if (effectCards >= 2) {
            bonuses -= 40;
            bonusDetails.push('2+ con efecto (-40)');
        }

        // 5. Penalización MENTAL (se añade desde fuera, lógica de juego)
        // Esto se suma después en el juego, o aquí si pasamos contexto.

        this.score = baseScore + bonuses;
        this.bonusDetails = bonusDetails; // Guardar para UI

        return this.score;
    }

    // Obtener la carta más alejada de la cuadrícula (para regla de descarte)
    getFarthestCardPosition() {
        // Lógica: buscar la primera carta en el orden de la cuadrícula
        // que esté más alejada del centro
        const positions = [0, 1, 2, 3];

        // Orden de prioridad para descartar (más alejado primero)
        const priority = [0, 1, 2, 3]; // Ajustar según la lógica del juego

        for (let pos of priority) {
            if (this.hand[pos] !== null) {
                return pos;
            }
        }

        return -1;
    }

    // Verificar si puede formar "BRAIN" (todas las cartas del mismo color)
    canFormBrain() {
        const cards = this.hand.filter(card => card !== null);
        if (cards.length !== 4) return false;

        const firstColor = cards[0].color;
        return cards.every(card => card.color === firstColor);
    }

    // Resetear conocimiento de cartas
    resetKnowledge() {
        this.knownCards = [false, false, false, false];
    }

    // Obtener información de la mano (para IA)
    getHandInfo() {
        return this.hand.map((card, index) => ({
            card: card,
            known: this.knownCards[index],
            position: index
        }));
    }

    // Revelar todas las cartas al final del juego
    revealAllCards() {
        this.knownCards = [true, true, true, true];
    }

    // Obtener posiciones vacías
    getEmptyPositions() {
        return this.hand
            .map((card, index) => card === null ? index : -1)
            .filter(index => index !== -1);
    }

    // Obtener posiciones ocupadas
    getOccupiedPositions() {
        return this.hand
            .map((card, index) => card !== null ? index : -1)
            .filter(index => index !== -1);
    }

    // Clonar jugador (para simulaciones de IA)
    clone() {
        const cloned = new Player(this.name, this.isAI);
        cloned.hand = this.hand.map(card => card ? card.clone() : null);
        cloned.knownCards = [...this.knownCards];
        cloned.score = this.score;
        return cloned;
    }
}
