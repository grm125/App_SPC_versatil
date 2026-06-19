/**
 * automation/local-recovery.js
 * Módulo de recuperación local y persistencia ante fallos para SPC Prosesskontroll.
 */

const RECOVERY_KEY = 'spc_active_session';

/**
 * Guarda el estado actual de la sesión de medición en el almacenamiento local.
 * Se ejecuta de forma síncrona tras cada cambio crítico de estado.
 * @param {Object} state - Estado global de la aplicación.
 */
function saveStateToRecovery(state) {
    try {
        // Evitamos guardar si el proceso ya fue marcado como completado de manera formal
        if (state.excelDownloaded) {
            clearRecoverySession();
            return;
        }

        // Serialización completa del estado estructurado de la sesión activa de metrología
        const sessionData = {
            config: state.config,
            measurements: state.measurements,
            piecesToMeasure: state.piecesToMeasure,
            currentPieceIndex: state.currentPieceIndex,
            failureCount: state.failureCount,
            isAlarmMode: state.isAlarmMode,
            alarmQueue: state.alarmQueue,
            lastStateSnapshot: state.lastStateSnapshot,
            timestamp: new Date().toISOString()
        };

        localStorage.setItem(RECOVERY_KEY, JSON.stringify(sessionData));
    } catch (error) {
        console.error("Error al persistir la sesión local en planta (LocalStorage full o bloqueado):", error);
    }
}

/**
 * Comprueba si existe una sesión interrumpida en el almacenamiento local.
 * @returns {Object|null} Datos de la sesión recuperada o null si no existe ninguna.
 */
function checkInterruptedSession() {
    try {
        const rawData = localStorage.getItem(RECOVERY_KEY);
        if (!rawData) return null;

        const sessionData = JSON.parse(rawData);
        
        // Validación rigurosa de integridad estructural antes de inyectar datos al flujo de la PWA
        if (sessionData && sessionData.config && Array.isArray(sessionData.measurements)) {
            console.warn(`[SPC Recovery] Gjenopprettet avbrutt økt for ordrenummer: ${sessionData.config.order}`);
            return sessionData;
        }
        return null;
    } catch (error) {
        console.error("Error al leer o parsear la sesión de recuperación:", error);
        return null;
    }
}

/**
 * Elimina de forma definitiva la sesión de recuperación (al finalizar u ordenar un reset).
 */
function clearRecoverySession() {
    localStorage.removeItem(RECOVERY_KEY);
    console.log("[SPC Recovery] Historial de gjenoppretting slettet korrekt.");
}

// Exportación lógica para compatibilidad con módulos e inyección en script.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { saveStateToRecovery, checkInterruptedSession, clearRecoverySession };
}