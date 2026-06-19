/**
 * automation/factory-alerts.js
 * Módulo de alertas críticas optimizado para el disparador nativo de Webhooks de Teams en Power Automate.
 * Incluye soporte analítico preventivo para control estadístico de procesos (Reglas Western Electric / Nelson).
 */

const POWER_AUTOMATE_TEAMS_ENDPOINT = "https://defaultc454d92bc6d4435e9431a787b1c362.e5.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/336f0b84adf949148ff15d0be2dbb271/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=qgvtiiXECoXXkn-iKCp3FaB5smUNMgUCXginDpelsxE";

/**
 * Envía una tarjeta de mensaje enriquecida (MessageCard) directamente al canal de Teams.
 * @param {Object} config - Configuración de la orden de producción activa.
 * @param {Object} state - Estado global del proceso de control de calidad.
 * @param {string} alertType - Tipo de alerta: "CRITICAL" (Parada de máquina) o "TREND" (Desviación estadística).
 * @param {Object|null} trendDetails - Metadatos de la tendencia fuera de control detectada.
 */
async function sendFactoryAlert(config, state, alertType = "CRITICAL", trendDetails = null) {
    let teamsMessageCard = {};

    if (alertType === "TREND" && trendDetails) {
        // Formato de tarjeta preventiva: Evita paradas e identifica desviaciones en el comportamiento real del proceso
        teamsMessageCard = {
            "@type": "MessageCard",
            "@context": "http://schema.org/extensions",
            "themeColor": "F39C12", // Código de color naranja industrial para advertencias
            "summary": "ADVARSEL: Statistisk trendavvik detektert",
            "sections": [
                {
                    "activityTitle": "⚠️ **PREVENTIV ADVARSEL - STATISTISK TREND DETEKTERT!**",
                    "activitySubtitle": "Prosessavvik identifisert på fabrikkgulvet før produksjon av vrak (scrap).",
                    "facts": [
                        { "name": "Ordrenummer:", "value": String(config.order || "-") },
                        { "name": "Komponent / Artikkel:", "value": String(config.component || "-") },
                        { "name": "Maskin ID:", "value": String(config.machine || "-") },
                        { "name": "Berørt dimensjon:", "value": String(trendDetails.dimName || "-") },
                        { "name": "Detektert statistisk regel:", "value": String(trendDetails.rule || "-") },
                        { "name": "Analyse / Detaljer:", "value": String(trendDetails.details || "-") },
                        { "name": "Tidspunkt (CET):", "value": new Date().toLocaleString("no-NO") }
                    ],
                    "markdown": true
                }
            ]
        };
    } else {
        // Formato original: Alerta reactiva crítica por sobrepasar el límite absoluto de fallos (maxFailures)
        const lastMeasurement = state.measurements[state.measurements.length - 1];
        let failedDims = [];
        
        if (lastMeasurement && lastMeasurement.dimensionsReadings) {
            failedDims = lastMeasurement.dimensionsReadings
                .filter(dr => dr.generalStatus === "REJECTED")
                .map(dr => dr.name);
        }

        const failedDimsStr = failedDims.length > 0 ? failedDims.join(", ") : "Ukjent dimensjon";

        teamsMessageCard = {
            "@type": "MessageCard",
            "@context": "http://schema.org/extensions",
            "themeColor": "EF4444", // Código de color rojo para parada inmediata
            "summary": "ALARM: Prosess stanset på fabrikkgulvet",
            "sections": [
                {
                    "activityTitle": "🚨 **PROSESS STOPPET - MASKIN STANSET UMIDDELBART!**",
                    "activitySubtitle": "Grenseverdi for defekte deler er nådd. Operatør må iverksette tiltak.",
                    "facts": [
                        { "name": "Ordrenummer:", "value": String(config.order || "-") },
                        { "name": "Komponent / Artikkel:", "value": String(config.component || "-") },
                        { "name": "Maskin ID:", "value": String(config.machine || "-") },
                        { "name": "Registrerte feil:", "value": `${state.failureCount} av ${state.systemParams.maxFailures}` },
                        { "name": "Defekte dimensjoner:", "value": failedDimsStr },
                        { "name": "Tidspunkt (CET):", "value": new Date().toLocaleString("no-NO") }
                    ],
                    "markdown": true
                }
            ]
        };
    }

    try {
        const response = await fetch(POWER_AUTOMATE_TEAMS_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(teamsMessageCard)
        });

        if (response.ok) {
            console.log(`[SPC Alerts] MessageCard (${alertType}) vellykket sendt til Power Automate.`);
        } else {
            console.error("[SPC Alerts] Power Automate returnerte feilstatus:", response.status);
        }
    } catch (error) {
        console.error("[SPC Alerts] Nettverksfeil under sending til Power Platform:", error);
    }
}

/**
 * Escanea de forma predictiva el histórico en busca de patrones de inestabilidad estadística (Western Electric).
 * Diseñado para ejecutarse automáticamente en cada ciclo de medición.
 * @param {Object} config - Datos de configuración de la OP activa.
 * @param {Object} state - Estado global con el histórico de mediciones.
 */
function checkAndTriggerTrendAlerts(config, state) {
    if (!state.measurements || state.measurements.length < 7) return;

    const dimensions = state.config?.dimensions || [];
    
    for (let dim of dimensions) {
        const dimId = dim.id;
        
        // Obtener la serie cronológica de las medias muestrales registradas para esta dimensión
        const recentMeans = state.measurements
            .map(m => m.dimensionsReadings?.find(dr => dr.dimId === dimId)?.mean)
            .filter(val => val !== undefined && val !== null);

        if (recentMeans.length < 7) continue;

        const last7 = recentMeans.slice(-7);
        const totalMeans = recentMeans.reduce((s, v) => s + v, 0);
        const processMean = totalMeans / recentMeans.length; // Estimación dinámica de la línea central (μ)

        // --- REGLA DE TENDENCIA 1: 7 puntos consecutivos del mismo lado de la media ---
        const allAbove = last7.every(v => v > processMean);
        const allBelow = last7.every(v => v < processMean);
        
        if (allAbove || allBelow) {
            sendFactoryAlert(config, state, "TREND", {
                dimName: dim.name,
                rule: "Western Electric Regel 1 (7 punkter på samme side av senterlinjen)",
                details: allAbove ? "Konstant drift mot øvre kontrollgrense (UCL)." : "Konstant drift mot nedre kontrollgrense (LCL)."
            });
            return; // Detener evaluación temporal en este ciclo para no saturar el webhook
        }

        // --- REGLA DE TENDENCIA 2: 6 puntos consecutivos en aumento o descenso continuo ---
        if (recentMeans.length >= 6) {
            const last6 = recentMeans.slice(-6);
            let ascending = true;
            let descending = true;
            
            for (let i = 1; i < last6.length; i++) {
                if (last6[i] <= last6[i - 1]) ascending = false;
                if (last6[i] >= last6[i - 1]) descending = false;
            }
            
            if (ascending || descending) {
                sendFactoryAlert(config, state, "TREND", {
                    dimName: dim.name,
                    rule: "Western Electric Regel 2 (6 punkter på rad som øker eller synker kontinuerlig)",
                    details: ascending ? "Monotont stigende trend. Sannsynlig verktøyslitasje eller temperaturdrift." : "Monotont synkende trend."
                });
                return;
            }
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { sendFactoryAlert, checkAndTriggerTrendAlerts };
}